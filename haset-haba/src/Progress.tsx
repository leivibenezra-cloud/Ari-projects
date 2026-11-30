import { useMemo, useState } from 'react'
import { exKey, groupOf, todayKey } from './model'
import { useStore } from './store'
import { tap } from './native'
import { Group, Icon, Photo, Sheet, repsText, shortDate } from './ui'
import { PHOTOS } from './photos'
import { useUnits } from './units'
import { FavoritesSheet, Line as MLine, useMoment } from './motivation/ui'

type Point = { date: string; top: number }
type Line = { name: string; reps: string; pts: Point[] }

export function Progress({ onSettings }: { onSettings: () => void }) {
  const sessions = useStore((s) => s.sessions)
  const programs = useStore((s) => s.programs)
  const [open, setOpen] = useState<Line | null>(null)
  const [favs, setFavs] = useState(false)
  const un = useUnits()
  const favCount = useStore((s) => s.motivation?.favorites.length ?? 0)
  const weekMsg = useMoment('week', 'progress')

  const { lines, week, total } = useMemo(() => {
    const byName = new Map<string, { name: string; reps: string; pts: Map<string, number> }>()
    for (const sess of sessions) {
      const day = programs.find((p) => p.id === sess.programId)?.days.find((d) => d.id === sess.dayId)
      if (!day) continue
      for (const e of day.exercises) {
        const top = Math.max(0, ...(sess.sets[e.id] ?? []).map((s) => s.w ?? 0))
        if (!top) continue
        const k = exKey(e.name, e.reps)
        const row = byName.get(k) ?? { name: e.name, reps: e.reps, pts: new Map<string, number>() }
        row.pts.set(sess.date, Math.max(row.pts.get(sess.date) ?? 0, top))
        byName.set(k, row)
      }
    }
    const lines: Line[] = [...byName.values()]
      .map((r) => ({ name: r.name, reps: r.reps, pts: [...r.pts].map(([date, top]) => ({ date, top })).sort((a, b) => (a.date < b.date ? -1 : 1)) }))
      .sort((a, b) => b.pts.length - a.pts.length)
    const dates = new Set(sessions.filter((s) => Object.values(s.sets).some((x) => x.length)).map((s) => s.date))
    const weekAgo = todayKey(new Date(Date.now() - 6 * 86400000))
    return { lines, total: dates.size, week: [...dates].filter((d) => d >= weekAgo).length }
  }, [sessions, programs])

  return (
    <div className="progress-screen">
      <button className="gear floating" aria-label="הגדרות" onClick={() => { tap(); onSettings() }}><Icon name="gear" size={22} /></button>
      <header className="p-hero">
        <Photo photo={PHOTOS.progress} className="p-hero-photo" eager />
        <div className="p-hero-text">
          <h1>התקדמות</h1>
          <p className="p-count"><bdi>{week}</bdi><span>אימונים<br />ב־7 הימים האחרונים</span></p>
          <p className="p-count small"><bdi>{total}</bdi><span>אימונים<br />מאז שהתחלת</span></p>
        </div>
      </header>

      <div className="screen">
        {weekMsg && <div className="p-msg"><MLine msg={weekMsg} size="lg" /></div>}
        <button className="set-row" onClick={() => { tap(); setFavs(true) }}>
          <span>משפטים ששמרת</span>
          <span className="muted"><bdi>{favCount}</bdi></span>
        </button>

        {!lines.length && (
          <div className="empty">
            <Icon name="progress" size={30} />
            <p>אחרי שתסמן סטים עם משקל, יופיע כאן כל תרגיל עם המשקל הכי כבד שהרמת בכל אימון.</p>
          </div>
        )}

        {lines.length > 0 && (
          <>
            <h2 className="section-label">המשקל הכי כבד בכל תרגיל, מתוך מה שסימנת</h2>
            <ul className="p-list">
              {lines.map((l) => {
                const diff = Math.round((l.pts.at(-1)!.top - l.pts[0].top) * 10) / 10
                return (
                  <li key={l.name + l.reps}>
                    <button onClick={() => { tap(); setOpen(l) }}>
                      <span className="p-ex">
                        <span className="p-ex-name">{l.name}</span>
                        <span className="p-ex-meta">
                          <Group label={repsText(l.reps)} />
                          {l.pts.length < 2 ? 'אימון אחד עד עכשיו'
                            : diff !== 0 ? <>מאז <bdi>{shortDate(l.pts[0].date)}</bdi> · <bdi>{l.pts.length}</bdi> אימונים</>
                            : <>אותו משקל · <bdi>{l.pts.length}</bdi> אימונים</>}
                        </span>
                      </span>
                      {l.pts.length > 1 && diff !== 0 && (
                        <span className={`p-diff${diff > 0 ? ' up' : ''}`}><bdi dir="ltr">{diff > 0 ? '+' : '−'}{Math.abs(diff)}</bdi></span>
                      )}
                      <span className="p-top"><bdi>{un.show(l.pts.at(-1)!.top)}</bdi><small>{un.label}</small></span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </>
        )}
      </div>

      {favs && <FavoritesSheet onClose={() => setFavs(false)} />}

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
