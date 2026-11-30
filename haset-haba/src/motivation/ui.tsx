import { useEffect, useState } from 'react'
import type { Ctx, Msg } from './library'
import { CATEGORY_LABEL } from './library'
import { msgById, pick, toggleFavorite } from './engine'
import { useStore } from '../store'
import type { Program, Session } from '../model'
import { WEEKDAYS, todayKey } from '../model'
import { tap } from '../native'
import { Photo, Sheet } from '../ui'
import { PHOTOS } from '../photos'
import { useUnits } from '../units'

const NONE: string[] = []

/** Picks a message for a moment after render (never during it) and keeps it while `key` holds. */
/** Moments still shown in quiet mode: the daily line, the finish, and the gentle return. */
const QUIET_OK: Ctx[] = ['open', 'workout', 'missed']

export function useMoment(ctx: Ctx, key: string, enabled = true): Msg | null {
  const [msg, setMsg] = useState<Msg | null>(null)
  const mode = useStore((s) => s.settings.motivation)
  const allowed = enabled && (mode !== 'quiet' || QUIET_OK.includes(ctx))
  useEffect(() => {
    setMsg(allowed ? pick(ctx, key) : null)
  }, [ctx, key, allowed, mode])
  return msg
}

export function Fav({ id, light = false }: { id: string; light?: boolean }) {
  const on = useStore((s) => s.motivation?.favorites.includes(id) ?? false)
  return (
    <button
      className={`fav${on ? ' on' : ''}${light ? ' light' : ''}`}
      aria-pressed={on}
      aria-label={on ? 'להסיר מהמשפטים השמורים' : 'לשמור את המשפט'}
      onClick={(e) => { e.stopPropagation(); tap(); toggleFavorite(id) }}
    >
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden><path d="M6.5 3.5h11v17l-5.5-4-5.5 4z" /></svg>
    </button>
  )
}

/** A message with its attribution. `size` picks the typographic treatment. */
export function Line({ msg, size = 'md', fav = true }: { msg: Msg; size?: 'sm' | 'md' | 'lg' | 'xl'; fav?: boolean }) {
  return (
    <figure className={`mline mline-${size}`}>
      <blockquote>{msg.he}</blockquote>
      {(msg.author || fav) && (
        <figcaption>
          {msg.author && <span className="mline-by">{msg.author}{msg.ref && <small>, {msg.ref}</small>}</span>}
          {fav && <Fav id={msg.id} />}
        </figcaption>
      )}
    </figure>
  )
}

/** Days of the current program that passed in the last week with nothing logged. */
export function missedDay(program: Program, sessions: Session[]): string | null {
  const logged = new Set(sessions.filter((s) => Object.values(s.sets).some((x) => x.length)).map((s) => s.date))
  const start = todayKey(new Date(program.importedAt))
  for (let back = 1; back <= 6; back++) {
    const d = new Date()
    d.setDate(d.getDate() - back)
    const key = todayKey(d)
    if (key < start) break
    const planned = program.days.some((day) => day.weekday === d.getDay())
    if (planned && !logged.has(key)) return WEEKDAYS[d.getDay()]
  }
  return null
}

/** Full-screen moment for a personal record. Closes on tap or after 4 s. */
export function RecordMoment({ name, weight, msg, onClose }: { name: string; weight: number; msg: Msg | null; onClose: () => void }) {
  const un = useUnits()
  useEffect(() => {
    const id = setTimeout(onClose, 4000)
    return () => clearTimeout(id)
  }, [onClose])
  return (
    <div className="moment" role="dialog" aria-label="שיא חדש" onClick={onClose}>
      <Photo photo={PHOTOS.progress} className="moment-photo" eager />
      <div className="moment-body">
        <p className="moment-kicker">שיא אישי · {name}</p>
        <p className="moment-weight"><bdi>{un.show(weight)}</bdi><small>{un.label}</small></p>
        {msg && <Line msg={msg} size="md" />}
        <p className="moment-hint">נגיעה לחזרה לאימון</p>
      </div>
    </div>
  )
}

export function FavoritesSheet({ onClose }: { onClose: () => void }) {
  const ids = useStore((s) => s.motivation?.favorites ?? NONE)
  const list = ids.map(msgById).filter(Boolean) as Msg[]
  return (
    <Sheet title="משפטים ששמרת" onClose={onClose}>
      {!list.length && <p className="group-foot">עוד לא שמרת משפטים. נגיעה בסימנייה ליד משפט שומרת אותו כאן.</p>}
      <ul className="fav-list">
        {list.map((m) => (
          <li key={m.id}>
            <Line msg={m} size="sm" />
            <span className="fav-cat">{CATEGORY_LABEL[m.cat]}</span>
          </li>
        ))}
      </ul>
    </Sheet>
  )
}
