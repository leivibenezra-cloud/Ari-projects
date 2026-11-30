// Checks the motivation library and the picking rules. Run: npm run check:motivation
import { LIBRARY, type Ctx } from '../src/motivation/library'
import { SOURCES } from '../src/motivation/sources'
import { choose, poolFor, emptyMotivation } from '../src/motivation/engine'

const fail: string[] = []
const ok = (c: boolean, m: string) => { if (!c) fail.push(m) }

ok(LIBRARY.length >= 300, `library has ${LIBRARY.length} messages, needs 300`)
const ids = new Set<string>(); const texts = new Set<string>()
for (const m of LIBRARY) {
  ok(!ids.has(m.id), `duplicate id ${m.id}`); ids.add(m.id)
  ok(!texts.has(m.he), `duplicate text ${m.id}`); texts.add(m.he)
  ok(m.ctx.length > 0, `${m.id} has no moment`)
  if (m.kind === 'research') ok(!!m.source && m.source in SOURCES, `${m.id} research without a source`)
  if (m.kind === 'quote') ok(!!m.author && !!m.url && !!(m.en || m.note), `${m.id} quote missing author/url/verification note`)
  ok(!/—/.test(m.he), `${m.id} uses a long dash`)
  ok(!/ ,| \./.test(m.he), `${m.id} has a space before punctuation`)
  if (m.ctx.includes('set') || m.ctx.includes('exstart')) ok(m.he.length <= 48, `${m.id} too long for its moment (${m.he.length})`)
  // safety: pain may only be mentioned to say stop / check, and only in calm messages
  if (/כאב|כואב/.test(m.he)) ok(!!m.calm && /עוצרים|עצירה|לעצור|תגיד למאמן|רופא|בלי כאב|לדלג|החלמה|פציעה|יוטב|רגועים/.test(m.he), `${m.id} mentions pain without a stop/safety message`)
  if (m.mood === 'pain') ok(!!m.calm, `${m.id} pain mood must be calm`)
  ok(!/תתעלם|התעלם|דחוף דרך הכאב|no pain/i.test(m.he), `${m.id} encourages ignoring pain`)
  if (m.ctx.includes('mood')) ok(!!m.mood, `${m.id} mood message without a mood`)
}
const ctxs: Ctx[] = ['open', 'start', 'exstart', 'set', 'rest', 'exercise', 'workout', 'missed', 'week', 'pr']
const counts: Record<string, string> = {}
for (const c of ctxs) {
  const n = poolFor(c, false).length, calm = poolFor(c, true).length
  counts[c] = `${n} (calm ${calm})`
  ok(n >= 10, `moment ${c} has only ${n} messages`)
  if (c !== 'pr') ok(calm >= 5, `moment ${c} has only ${calm} calm messages for recovery mode`)
}
for (const c of ['missed', 'rest'] as Ctx[]) ok(poolFor(c, false).every((m) => m.calm), `a ${c} message is not calm`)

// no repeat until the pool is exhausted
const st = emptyMotivation()
for (const c of ctxs) {
  const pool = poolFor(c, false); const seen: string[] = []
  for (let i = 0; i < Math.min(pool.length, 60); i++) {
    const m = choose(c, { ...st, seen: [...seen].reverse() }, String(i))!
    ok(!seen.includes(m.id), `${c}: repeated ${m.id} after ${i} picks`); seen.push(m.id)
  }
}
const kinds = LIBRARY.reduce<Record<string, number>>((a, m) => ((a[m.kind] = (a[m.kind] ?? 0) + 1), a), {})
const cats = LIBRARY.reduce<Record<string, number>>((a, m) => ((a[m.cat] = (a[m.cat] ?? 0) + 1), a), {})
console.log('messages', LIBRARY.length, kinds)
console.log('categories', cats)
for (const mood of ['tired', 'stressed', 'strong', 'pain', 'doubt']) ok(LIBRARY.filter((m) => m.mood === mood).length >= 6, `mood ${mood} has fewer than 6 messages`)
console.log('per moment', counts)
console.log(fail.length ? `FAILED:\n- ${fail.join('\n- ')}` : 'all checks passed')
process.exit(fail.length ? 1 : 0)
