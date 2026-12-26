// Minimal, safe renderer for the answer format the prompt asks for:
// "## " headings, "- " / "1. " lists, **bold**, *italic*, citations [n] / [Mn].
// Everything is HTML-escaped first, so model output can never inject markup.

const esc = (s) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function inline(s) {
  return esc(s)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[\s(])\*(?!\s)(.+?)\*(?=[\s).,;:!?]|$)/g, "$1<em>$2</em>")
    .replace(/((?:\[M?\d{1,2}\])+)/g, (group) =>
      '<span class="cites">' + [...group.matchAll(/\[(M?)(\d{1,2})\]/g)].map(([, m, n]) =>
        `<button type="button" class="cite" data-cite="${m}${n}" aria-label="מקור ${m ? "MedlinePlus " : ""}${n}">${m}${n}</button>`).join("") + "</span>");
}

// levels: { headingText: levelKey } so sections can carry their evidence level.
export function render(text, levels = {}) {
  const lines = String(text).replace(/\r/g, "").split("\n");
  const out = [];
  let list = null, para = [];
  const flushPara = () => { if (para.length) { out.push(`<p>${inline(para.join(" "))}</p>`); para = []; } };
  const flushList = () => { if (list) { out.push(`<${list.tag}>${list.items.map((i) => `<li>${inline(i)}</li>`).join("")}</${list.tag}>`); list = null; } };
  let open = false;
  for (const raw of lines) {
    const line = raw.trim();
    const h = line.match(/^#{1,4}\s+(.*)$/);
    const ul = line.match(/^[-*•]\s+(.*)$/);
    const ol = line.match(/^\d+[.)]\s+(.*)$/);
    if (h) {
      flushPara(); flushList();
      if (open) out.push("</section>");
      const title = h[1].replace(/\*\*/g, "").replace(/:$/, "").trim();
      const lvl = levels[title] || "plain";
      out.push(`<section class="sec sec--${lvl}"><h3>${esc(title)}</h3>`);
      open = true;
    } else if (ul || ol) {
      flushPara();
      const tag = ul ? "ul" : "ol";
      if (!list || list.tag !== tag) { flushList(); list = { tag, items: [] }; }
      list.items.push((ul || ol)[1]);
    } else if (!line) { flushPara(); flushList(); }
    else { flushList(); para.push(line); }
  }
  flushPara(); flushList();
  if (open) out.push("</section>");
  return out.join("");
}
