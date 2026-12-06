import { useMemo, useState } from 'react'
import { exKey, todayKey, uid } from './model'
import { addGoal, getState, removeGoal, useStore, type Goal } from './store'
import { tap } from './native'
import { Group, Icon, Photo, Sheet, repsText, shortDate } from './ui'
import { PHOTOS } from './photos'
import { useUnits } from './units'
import { LibrarySheet, Line as MLine, useMoment } from './motivation/ui'
import { coachReport, reportText } from './coachReport'
import { Capacitor } from '@capacitor/core'
import { Share } from '@capacitor/share'
import { achievements, bestLifts, groupSets, journey, totals, workouts, type BestLift } from './stats'

type Point = { date: string; top: number }
type Line = { name: string; reps: string; pts: Point[] }
type View = 'numbers' | 'journey' | 'goals'

export function Progress({ onSettings }: { onSettings: () => void }) {
  const sessions = useStore((s) => s.sessions)
  const programs = useStore((s) => s.programs)
  const goals = useStore((s) => s.goals ?? NO_GOALS)
  const [view, setView] = useState<View>('numbers')
  const [open, setOpen] = useState<Line | null>(null)
  const [favs, setFavs] = useState(false)
  const [report, setReport] = useState(false)
  const un = useUnits()
  const favCount = useStore((s) => s.motivation?.favorites.length ?? 0)
  const weekMsg = useMoment('week', 'progress')

  const data = useMemo(() => {
    const st = getState()
    const ws = workouts(st)
    const lines = new Map<string, Line>()
    for (const w of ws) for (const [k, t] of w.top) {
      if (!t.w) continue
      const row = lines.get(k) ?? { name: t.name, reps: t.reps, pts: [] }
      const same = row.pts.find((p) => p.date === w.date)
      if (same) same.top = Math.max(same.top, t.w); else row.pts.push({ date: w.date, top: t.w })
      lines.set(k, row)
    }
    return {
      ws,
      t: totals(ws),
      lines: [...lines.values()].sort((a, b) => b.pts.length - a.pts.length),
      best: bestLifts(ws),
      groups: groupSets(st),
      ach: achievements(st, ws),
      journey: journey(st, ws),
    }
  }, [sessions, programs]) // eslint-disable-line react-hooks/exhaustive-deps

  const { t } = data
  const earned = data.ach.filter((a) => a.date).length

  return (
    <div className="progress-screen">
      <button className="gear floating" aria-label="הגדרות" onClick={() => { tap(); onSettings() }}><Icon name="gear" size={22} /></button>
      <header className="p-hero">
        <Photo photo={view === 'journey' ? PHOTOS.journey : view === 'goals' ? PHOTOS.goals : PHOTOS.progress} className="p-hero-photo" eager key={view} />
        <div className="p-hero-text">
          <h1>{view === 'journey' ? 'המסע שלי' : view === 'goals' ? 'מטרות' : 'התקדמות'}</h1>
          <p className="p-count"><bdi>{t.thisMonth}</bdi><span>אימונים<br />החודש</span></p>
          <p className="p-count small"><bdi>{t.workouts}</bdi><span>אימונים<br />מאז שהתחלת</span></p>
        </div>
      </header>

      <div className="screen">
        <div className="p-tabs" role="tablist" aria-label="תצוגה">
          {([['numbers', 'מספרים'], ['journey', 'המסע שלי'], ['goals', 'מטרות']] as const).map(([id, label]) => (
            <button key={id} role="tab" aria-selected={view === id} onClick={() => { tap(); setView(id) }}>{label}</button>
          ))}
        </div>

        {view === 'numbers' && (
          <>
            {weekMsg && <div className="p-msg"><MLine msg={weekMsg} size="lg" /></div>}
            {!data.ws.length && (
              <div className="empty"><Icon name="progress" size={30} /><p>אחרי האימון הראשון שתסמן, יופיעו כאן המספרים שלך. רק ממה שבאמת נרשם.</p></div>
            )}
            {data.ws.length > 0 && (
              <>
                <section className="p-stats" aria-label="סיכום">
                  <div><bdi>{t.weekStreak}</bdi><span>{t.weekStreak === 1 ? 'שבוע ברצף' : 'שבועות ברצף'} עם אימון</span></div>
                  <div><bdi>{t.sets.toLocaleString('he-IL')}</bdi><span>סטים בסך הכול</span></div>
                  <div><bdi>{Math.round(un.show(t.volume) / 1000).toLocaleString('he-IL')}</bdi><span>אלף {un.label} הורמו (משקל × חזרות)</span></div>
                </section>

                <h2 className="section-label">השבוע מול השבוע שעבר</h2>
                <table className="p-compare">
                  <thead><tr><th scope="col" /><th scope="col">השבוע</th><th scope="col">שבוע שעבר</th></tr></thead>
                  <tbody>
                    <tr><th scope="row">אימונים</th><td><bdi>{t.thisWeek.workouts}</bdi></td><td><bdi>{t.lastWeek.workouts}</bdi></td></tr>
                    <tr><th scope="row">סטים</th><td><bdi>{t.thisWeek.sets}</bdi></td><td><bdi>{t.lastWeek.sets}</bdi></td></tr>
                    <tr><th scope="row">נפח ({un.label})</th><td><bdi>{Math.round(un.show(t.thisWeek.volume)).toLocaleString('he-IL')}</bdi></td><td><bdi>{Math.round(un.show(t.lastWeek.volume)).toLocaleString('he-IL')}</bdi></td></tr>
                  </tbody>
                </table>
                <p className="fine top0">החודש <bdi>{t.thisMonth}</bdi> אימונים, בחודש שעבר <bdi>{t.lastMonth}</bdi>.</p>

                <h2 className="section-label">המשקל הכי כבד בכל תרגיל</h2>
                <ul className="p-list">
                  {data.lines.map((l) => {
                    const diff = Math.round((l.pts.at(-1)!.top - l.pts[0].top) * 10) / 10
                    return (
                      <li key={l.name + l.reps}>
                        <button onClick={() => { tap(); setOpen(l) }}>
                          <span className="p-ex">
                            <span className="p-ex-name">{l.name}</span>
                            <span className="p-ex-meta">
                              <Group label={repsText(l.reps)} />
                              {l.pts.length < 2 ? 'אימון אחד עד עכשיו' : <>מאז <bdi>{shortDate(l.pts[0].date)}</bdi> · <bdi>{l.pts.length}</bdi> אימונים</>}
                            </span>
                          </span>
                          {l.pts.length > 1 && diff !== 0 && (
                            <span className={`p-diff${diff > 0 ? ' up' : ''}`}><bdi dir="ltr">{diff > 0 ? '+' : '−'}{un.show(Math.abs(diff))}</bdi></span>
                          )}
                          <span className="p-top"><bdi>{un.show(l.pts.at(-1)!.top)}</bdi><small>{un.label}</small></span>
                        </button>
                      </li>
                    )
                  })}
                </ul>

                {data.groups.length > 0 && (
                  <>
                    <h2 className="section-label">סטים לפי קבוצת שריר, 28 הימים האחרונים</h2>
                    <ul className="p-groups">
                      {data.groups.map((g) => (
                        <li key={g.label}>
                          <span>{g.label}</span>
                          <span className="p-bar" aria-hidden><i style={{ transform: `scaleX(${g.sets / data.groups[0].sets})` }} /></span>
                          <bdi>{g.sets}</bdi>
                        </li>
                      ))}
                    </ul>
                    <p className="fine top0">הקבוצה נקבעת לפי שם התרגיל, ולכן היא הערכה. תרגיל ששמו לא מזוהה נספר כ"כללי".</p>
                  </>
                )}
              </>
            )}
            <button className="set-row" onClick={() => { tap(); setReport(true) }}>
              <span className="set-row-text">סיכום למאמן<small>14 הימים האחרונים, מוכן לשליחה בוואטסאפ</small></span>
              <Icon name="share" size={18} />
            </button>
            <button className="set-row" onClick={() => { tap(); setFavs(true) }}>
              <span className="set-row-text">ספריית המשפטים<small>חיפוש, קטגוריות, שמורים ושיתוף כתמונה</small></span>
              <span className="muted"><bdi>{favCount}</bdi> שמורים</span>
            </button>
          </>
        )}

        {view === 'journey' && (
          <>
            <h2 className="section-label">הישגים · <bdi>{earned}</bdi> מתוך <bdi>{data.ach.length}</bdi></h2>
            <ul className="ach">
              {data.ach.map((a) => (
                <li key={a.id} className={a.date ? 'got' : ''}>
                  <span className="ach-mark" aria-hidden><Icon name="star" size={18} /></span>
                  <span className="ach-text"><b>{a.title}</b><small>{a.detail}</small></span>
                  <span className="ach-date">{a.date ? <bdi>{shortDate(a.date)}</bdi> : 'עוד לא'}</span>
                </li>
              ))}
            </ul>
            <h2 className="section-label">ציר הזמן</h2>
            {!data.journey.length && <p className="fine top0">כאן יופיעו תוכניות, שיאים והישגים, לפי הסדר שבו קרו.</p>}
            <ol className="timeline">
              {data.journey.map((j, i) => (
                <li key={i} className={`tl-${j.kind}`}>
                  <span className="tl-date"><bdi>{shortDate(j.date)}</bdi></span>
                  <span className="tl-body">
                    <b>{j.title}</b>
                    {j.detail && <small>{j.detail}</small>}
                    {j.rec && <small><bdi>{un.show(j.rec.from)}</bdi> ← <bdi>{un.show(j.rec.to)}</bdi> {un.label}</small>}
                  </span>
                </li>
              ))}
            </ol>
          </>
        )}

        {view === 'goals' && <Goals goals={goals} best={data.best} thisMonth={t.thisMonth} />}
      </div>

      {favs && <LibrarySheet onClose={() => setFavs(false)} favoritesFirst />}
      {report && <ReportSheet onClose={() => setReport(false)} />}

      {open && (
        <Sheet title={`${open.name}, ${repsText(open.reps)}`} onClose={() => setOpen(null)}>
          <Bars line={open} />
          <ul className="group">
            {[...open.pts].reverse().map((p) => (
              <li key={p.date} className="kv"><bdi className="num">{shortDate(p.date)}</bdi><span><bdi className="num">{un.show(p.top)}</bdi> {un.label}</span></li>
            ))}
          </ul>
        </Sheet>
      )}
    </div>
  )
}

const NO_GOALS: Goal[] = []

/** Personal goals. Monthly target is capped at what the coach's program plans, so the app never pushes extra sessions. */
function Goals({ goals, best, thisMonth }: { goals: Goal[]; best: BestLift[]; thisMonth: number }) {
  const un = useUnits()
  const program = useStore((s) => s.programs[0])
  const perWeek = program?.days.filter((d) => d.weekday != null).length || program?.days.length || 0
  const maxMonthly = Math.ceil(perWeek * 4.3)
  const [adding, setAdding] = useState<'lift' | 'monthly' | null>(null)
  const [pick, setPick] = useState(best[0]?.key ?? '')
  const [target, setTarget] = useState('')
  const [err, setErr] = useState('')

  const save = () => {
    const v = parseFloat(target.replace(',', '.'))
    if (!Number.isFinite(v) || v <= 0) { setErr('צריך מספר.'); return }
    if (adding === 'monthly') {
      if (v > maxMonthly) { setErr(`התוכנית שלך היא ${perWeek} אימונים בשבוע, כלומר עד ${maxMonthly} בחודש. מטרה גבוהה מזה דוחפת לאימון יתר.`); return }
      addGoal({ id: uid(), kind: 'monthly', target: Math.round(v), created: Date.now() })
    } else {
      const b = best.find((x) => x.key === pick)
      if (!b) { setErr('צריך לבחור תרגיל.'); return }
      addGoal({ id: uid(), kind: 'lift', key: b.key, name: b.name, reps: b.reps, target: un.toKg(v), created: Date.now() })
    }
    setAdding(null); setTarget(''); setErr('')
  }

  return (
    <>
      <h2 className="section-label">המטרות שלך</h2>
      {!goals.length && <p className="fine top0">אין עדיין מטרות. מטרה טובה היא מדויקת, למשל "בנץ 100 ק״ג לחמש חזרות", ולא "להיות חזק".</p>}
      <ul className="goals">
        {goals.map((g) => {
          const cur = g.kind === 'monthly' ? thisMonth : best.find((b) => b.key === g.key)?.w ?? 0
          const pct = Math.min(1, cur / g.target)
          return (
            <li key={g.id}>
              <div className="goal-top">
                <span className="goal-name">{g.kind === 'monthly' ? 'אימונים החודש' : <>{g.name} <small>{repsText(g.reps)}</small></>}</span>
                <button className="icon-btn" aria-label="למחוק מטרה" onClick={() => { tap(); removeGoal(g.id) }}><Icon name="trash" size={16} /></button>
              </div>
              <p className="goal-nums">
                <bdi>{g.kind === 'monthly' ? cur : un.show(cur)}</bdi>
                <span> מתוך <bdi>{g.kind === 'monthly' ? g.target : un.show(g.target)}</bdi>{g.kind === 'lift' ? ` ${un.label}` : ''}</span>
                {pct >= 1 && <b className="goal-done">הושג</b>}
              </p>
              <span className="p-bar big" aria-hidden><i style={{ transform: `scaleX(${pct})` }} /></span>
            </li>
          )
        })}
      </ul>

      {!adding && (
        <div className="goal-add">
          <button className="link strong" disabled={!best.length} onClick={() => { tap(); setAdding('lift') }}><Icon name="plus" size={18} />מטרת משקל בתרגיל</button>
          <button className="link strong" onClick={() => { tap(); setAdding('monthly') }}><Icon name="plus" size={18} />מטרת אימונים לחודש</button>
          {!best.length && <p className="fine top0">מטרת משקל אפשר להגדיר אחרי שנרשם משקל בתרגיל.</p>}
        </div>
      )}
      {adding && (
        <div className="goal-form">
          {adding === 'lift' && (
            <label className="st-field" htmlFor="goal-ex">
              <span>תרגיל</span>
              <select id="goal-ex" value={pick} onChange={(e) => setPick(e.target.value)}>
                {best.map((b) => <option key={b.key} value={b.key}>{b.name}, {repsText(b.reps)} (עכשיו {un.show(b.w)})</option>)}
              </select>
            </label>
          )}
          <label className="st-field" htmlFor="goal-target">
            <span>{adding === 'lift' ? `משקל יעד (${un.label})` : `כמה אימונים בחודש (עד ${maxMonthly}, לפי התוכנית)`}</span>
            <input id="goal-target" inputMode="decimal" value={target} onChange={(e) => setTarget(e.target.value)} />
          </label>
          {err && <p className="error" role="alert">{err}</p>}
          <div className="st-confirm-btns">
            <button className="go slim" onClick={() => { tap(); save() }}>שמירת המטרה</button>
            <button className="link" onClick={() => { setAdding(null); setErr('') }}>ביטול</button>
          </div>
        </div>
      )}
      <p className="fine">מטרות לא משנות את התוכנית של המאמן. הן רק מראות כמה נשאר.</p>
    </>
  )
}

/** Top weight per workout. Oldest on the right, as Hebrew reads. */
function Bars({ line }: { line: Line }) {
  const un = useUnits()
  const pts = line.pts.slice(-10)
  const max = Math.max(...pts.map((p) => p.top))
  const floor = 0 // bars start at zero so their heights stay honest
  const W = 320, H = 180, top = 22, bottom = 24
  const bw = Math.min(36, (W / pts.length) * 0.56)
  const step = W / pts.length
  const y = (v: number) => top + (1 - (v - floor) / (max - floor || 1)) * (H - top - bottom)
  return (
    <figure className="chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`המשקל הכי כבד ב־${pts.length} האימונים האחרונים`}>
        <line x1="0" x2={W} y1={H - bottom} y2={H - bottom} className="axis" />
        {pts.map((p, i) => {
          const cx = W - step * (i + 0.5)
          const last = i === pts.length - 1
          return (
            <g key={p.date} className={last ? 'last' : ''}>
              <rect x={cx - bw / 2} y={y(p.top)} width={bw} height={H - bottom - y(p.top)} rx="6" />
              <text x={cx} y={y(p.top) - 6} textAnchor="middle" className="val">{un.show(p.top)}</text>
              <text x={cx} y={H - 6} textAnchor="middle" className="lab">{shortDate(p.date)}</text>
            </g>
          )
        })}
      </svg>
      <figcaption>{un.label}, מהאימון הראשון (מימין) לאחרון</figcaption>
    </figure>
  )
}

/** Rule-based summary for the coach, plus an honest note about the AI coach. */
function ReportSheet({ onClose }: { onClose: () => void }) {
  const r = useMemo(() => coachReport(getState()), [])
  const [status, setStatus] = useState('')
  const send = async () => {
    tap()
    const text = reportText(r)
    try {
      if (Capacitor.isNativePlatform()) { await Share.share({ title: r.title, text }); setStatus('נפתח תפריט השיתוף.') }
      else if (navigator.share) {
        try { await navigator.share({ title: r.title, text }); setStatus('נפתח תפריט השיתוף.') }
        catch (e) { if ((e as Error)?.name !== 'AbortError') throw e }
      }
      else { await navigator.clipboard.writeText(text); setStatus('הסיכום הועתק. אפשר להדביק בוואטסאפ.') }
    } catch { setStatus('ההעתקה לא הצליחה. אפשר לסמן את הטקסט ולהעתיק ידנית.') }
  }
  return (
    <Sheet title="סיכום למאמן" onClose={onClose} action={<button className="text-btn strong" onClick={send}>שליחה</button>}>
      <p className="fine top0">הסיכום נבנה מכללים פשוטים על מה שנרשם. הוא לא משנה את התוכנית ולא נותן עצות רפואיות.</p>
      <ul className="report">{r.lines.map((l, i) => <li key={i}>{l}</li>)}</ul>
      {r.questions.length > 0 && (
        <>
          <h3 className="group-head">שאלות שאפשר לשאול את המאמן</h3>
          <ul className="report q">{r.questions.map((q, i) => <li key={i}>{q}</li>)}</ul>
        </>
      )}
      <button className="primary" onClick={send}>{Capacitor.isNativePlatform() || 'share' in navigator ? 'שליחה למאמן' : 'העתקת הסיכום'}</button>
      {status && <p className="st-msg" role="status">{status}</p>}
      <div className="ai-box">
        <h3>מאמן AI</h3>
        <p>לא פעיל: לא הוגדר מפתח API. כשיוגדר, הוא יוכל להסביר תרגילים, לסכם את ההיסטוריה ולענות על שאלות על ההתקדמות, רק מתוך מה שנרשם. הוא לא ישנה את התוכנית של המאמן ולא ייתן אבחנות רפואיות.</p>
      </div>
    </Sheet>
  )
}
