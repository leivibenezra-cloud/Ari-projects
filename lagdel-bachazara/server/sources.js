// Scientific sources. Everything returned here comes from the APIs themselves;
// nothing is generated. Europe PMC is primary (it indexes all of PubMed/MEDLINE and
// returns abstracts + publication types in one call); PubMed E-utilities is the fallback.

const TOOL = "lagdel-research"; // NCBI asks clients to identify themselves
const UA = { "User-Agent": "lagdel-research/1.0 (educational, non-commercial)" };
const T = 12000;

const stripTags = (s) => String(s || "")
  .replace(/<[^>]+>/g, " ")
  .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&amp;/g, "&")
  .replace(/<[^>]+>/g, " ")
  .replace(/\s+/g, " ").trim();
const clip = (s, n) => (s.length > n ? s.slice(0, n).replace(/\s\S*$/, "") + "…" : s);

// Study type from publication types, strongest first.
const TYPES = [
  ["guideline", /guideline/i, 5],
  ["meta-analysis", /meta-analysis/i, 4.5],
  ["systematic review", /systematic/i, 4],
  ["randomized trial", /randomi[sz]ed controlled trial/i, 3],
  ["clinical trial", /clinical trial/i, 2],
  ["review", /review/i, 2],
  ["preprint", /preprint/i, -1],
];
export function studyType(pubTypes) {
  const all = (pubTypes || []).join(" | ");
  for (const [name, re, w] of TYPES) if (re.test(all)) return { type: name, weight: w };
  return { type: "study", weight: 1 };
}

export function score(r, rank) {
  const thisYear = new Date().getFullYear();
  const age = r.year ? Math.max(0, thisYear - r.year) : 15;
  const cites = Math.min(2.5, Math.log10((r.citedBy || 0) + 1));
  return +(studyType(r.pubTypes).weight * 1.2 + Math.max(0, 3 - rank * 0.35) + Math.max(0, 1.5 - age * 0.1) + cites + (r.abstract ? 1 : -3)).toFixed(2);
}

function authorsShort(list) {
  if (!list.length) return "";
  return list.length > 3 ? list.slice(0, 3).join(", ") + " et al." : list.join(", ");
}

function epmcRecord(x, i) {
  const pubTypes = [].concat(x.pubTypeList?.pubType || []);
  const authors = (x.authorList?.author || []).map((a) => a.fullName || [a.lastName, a.initials].filter(Boolean).join(" ")).filter(Boolean);
  const rec = {
    id: x.pmid ? "pmid:" + x.pmid : x.doi ? "doi:" + x.doi : "epmc:" + x.id,
    pmid: x.pmid || null, pmcid: x.pmcid || null, doi: x.doi || null,
    title: stripTags(x.title).replace(/\.$/, ""),
    authors: authorsShort(authors),
    year: Number(x.pubYear) || null,
    journal: stripTags(x.journalInfo?.journal?.title || x.bookOrReportDetails?.publisher || (x.source === "PPR" ? "Preprint" : "")),
    pubTypes,
    preprint: x.source === "PPR",
    openAccess: x.isOpenAccess === "Y",
    citedBy: Number(x.citedByCount) || 0,
    abstract: clip(stripTags(x.abstractText), 1600),
    url: x.pmid ? `https://pubmed.ncbi.nlm.nih.gov/${x.pmid}/` : x.doi ? `https://doi.org/${x.doi}` : `https://europepmc.org/article/${x.source}/${x.id}`,
    via: "Europe PMC",
  };
  rec.type = studyType(pubTypes).type;
  rec.score = score(rec, i);
  return rec;
}

// Two passes over title+abstract: Europe PMC's default order (favours recent work) and
// most-cited (the established literature). Merged, de-duplicated, scored.
export async function europePMC(query, { reviewsOnly = false, size = 8, fromYear } = {}) {
  let q = `TITLE_ABS:(${query}) AND HAS_ABSTRACT:y AND (SRC:MED OR SRC:PPR)`;
  if (reviewsOnly) q += ' AND (PUB_TYPE:"review" OR PUB_TYPE:"systematic-review" OR PUB_TYPE:"meta-analysis" OR PUB_TYPE:"practice guideline" OR PUB_TYPE:"guideline")';
  if (fromYear) q += ` AND PUB_YEAR:[${fromYear} TO ${new Date().getFullYear()}]`;
  const page = String(Math.min(size, 20));
  const get = async (extra) => {
    const r = await fetch("https://www.ebi.ac.uk/europepmc/webservices/rest/search?" + new URLSearchParams({ query: q, format: "json", resultType: "core", pageSize: page, ...extra }), { headers: UA, signal: AbortSignal.timeout(T) });
    if (!r.ok) throw new Error("europepmc " + r.status);
    return r.json();
  };
  const [recent, cited] = await Promise.all([get({}), get({ sort: "CITED desc" }).catch(() => null)]);
  const seen = new Set(), results = [];
  const lists = [recent.resultList?.result || [], cited?.resultList?.result || []];
  for (let i = 0; i < Math.max(...lists.map((l) => l.length)); i++) {
    for (const l of lists) {
      if (!l[i]) continue;
      const rec = epmcRecord(l[i], i);
      if (seen.has(rec.id)) continue;
      seen.add(rec.id); results.push(rec);
    }
  }
  return { total: recent.hitCount || 0, results: results.slice(0, size) };
}

// --- PubMed E-utilities (fallback) ---
const tag = (xml, name) => { const m = xml.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`)); return m ? stripTags(m[1]) : ""; };
const tags = (xml, name) => [...xml.matchAll(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`, "g"))].map((m) => m[1]);

export async function pubmed(query, { reviewsOnly = false, size = 8, fromYear } = {}) {
  const key = process.env.NCBI_API_KEY ? { api_key: process.env.NCBI_API_KEY } : {};
  let term = `(${query}) AND hasabstract`;
  if (reviewsOnly) term += " AND (systematic review[pt] OR meta-analysis[pt] OR review[pt] OR guideline[pt] OR practice guideline[pt])";
  if (fromYear) term += ` AND ${fromYear}:3000[dp]`;
  const base = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/";
  const s = await fetch(base + "esearch.fcgi?" + new URLSearchParams({ db: "pubmed", term, retmax: String(Math.min(size, 20)), retmode: "json", sort: "relevance", tool: TOOL, ...key }), { headers: UA, signal: AbortSignal.timeout(T) });
  if (!s.ok) throw new Error("pubmed esearch " + s.status);
  const sd = await s.json();
  const ids = sd.esearchresult?.idlist || [];
  if (!ids.length) return { total: Number(sd.esearchresult?.count) || 0, results: [] };
  const f = await fetch(base + "efetch.fcgi?" + new URLSearchParams({ db: "pubmed", id: ids.join(","), retmode: "xml", tool: TOOL, ...key }), { headers: UA, signal: AbortSignal.timeout(T) });
  if (!f.ok) throw new Error("pubmed efetch " + f.status);
  const xml = await f.text();
  const arts = tags(xml, "PubmedArticle");
  const results = arts.map((a, i) => {
    const pmid = tag(a, "PMID");
    const authors = tags(a, "Author").map((x) => [tag(x, "LastName"), tag(x, "Initials")].filter(Boolean).join(" ") || tag(x, "CollectiveName")).filter(Boolean);
    const abs = tags(a, "AbstractText").map((t) => stripTags(t)).join(" ");
    const pubTypes = tags(a, "PublicationType").map(stripTags);
    const doiM = a.match(/<ArticleId IdType="doi">([^<]+)<\/ArticleId>/);
    const pubDate = (a.match(/<PubDate>([\s\S]*?)<\/PubDate>/) || [])[1] || "";
    const year = Number((pubDate.match(/\d{4}/) || [])[0]) || null;
    const rec = {
      id: "pmid:" + pmid, pmid, pmcid: null, doi: doiM ? doiM[1] : null,
      title: tag(a, "ArticleTitle").replace(/\.$/, ""),
      authors: authorsShort(authors), year,
      journal: tag(a, "Title"), pubTypes, preprint: false, openAccess: false, citedBy: 0,
      abstract: clip(abs, 1600),
      url: `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`, via: "PubMed",
    };
    rec.type = studyType(pubTypes).type;
    rec.score = score(rec, i);
    return rec;
  });
  return { total: Number(sd.esearchresult?.count) || results.length, results };
}

// Europe PMC first; PubMed if it fails.
const byScore = (out) => ({ ...out, results: out.results.sort((a, b) => b.score - a.score) });
export async function literature(query, opts) {
  try { return { ...byScore(await europePMC(query, opts)), engine: "Europe PMC" }; }
  catch (e) {
    try { return { ...byScore(await pubmed(query, opts)), engine: "PubMed" }; }
    catch (e2) { const err = new Error("Both literature services failed"); err.cause = [e.message, e2.message]; throw err; }
  }
}

// --- MedlinePlus health topics (NLM, consumer-level, reviewed) ---
export async function medline(term, lang = "en", n = 2) {
  const db = lang === "es" ? "healthTopicsSpanish" : "healthTopics";
  const r = await fetch("https://wsearch.nlm.nih.gov/ws/query?" + new URLSearchParams({ db, term, retmax: String(n) }), { headers: UA, signal: AbortSignal.timeout(T) });
  if (!r.ok) throw new Error("medlineplus " + r.status);
  const xml = await r.text();
  return [...xml.matchAll(/<document[^>]*url="([^"]+)"[^>]*>([\s\S]*?)<\/document>/g)].map(([, url, doc]) => {
    const field = (name) => { const m = doc.match(new RegExp(`<content name="${name}">([\\s\\S]*?)</content>`)); return m ? stripTags(m[1]) : ""; };
    return { id: "mlp:" + url, title: field("title"), url, summary: clip(field("FullSummary"), 1400), via: "MedlinePlus", lang: db === "healthTopicsSpanish" ? "es" : "en" };
  }).filter((x) => x.title && x.summary);
}
