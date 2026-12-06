import { useEffect, useRef, useState, type ReactNode } from 'react'
import { todayKey } from './model'
import { useUnits } from './units'

/* ---------- words ---------- */

export const setsText = (n: number) => (n === 1 ? 'סט אחד' : `${n} סטים`)
export const repsText = (r: string) => (r === '1' ? 'חזרה אחת' : `${r} חזרות`)

export function ago(date: string) {
  const days = Math.round((Date.parse(todayKey()) - Date.parse(date)) / 86400000)
  if (days <= 0) return 'היום'
  if (days === 1) return 'אתמול'
  if (days < 7) return `לפני ${days} ימים`
  if (days < 14) return 'לפני שבוע'
  return `לפני ${Math.round(days / 7)} שבועות`
}

export const shortDate = (d: string | number) =>
  new Date(d).toLocaleDateString('he-IL', { day: 'numeric', month: 'numeric' })

/* ---------- icons: one stroke family, 1.75 wide, round caps ---------- */

const paths = {
  check: 'M5 12.5 9.5 17 19 7.5',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  workout: 'M3.5 9v6M6.5 6.5v11M17.5 6.5v11M20.5 9v6M6.5 12h11',
  week: 'M5 5.5h14a1.5 1.5 0 0 1 1.5 1.5v11.5A1.5 1.5 0 0 1 19 20H5a1.5 1.5 0 0 1-1.5-1.5V7A1.5 1.5 0 0 1 5 5.5ZM3.5 10h17M8 3.5v4M16 3.5v4',
  food: 'M7 3.5v7.5a2.5 2.5 0 0 0 2.5 2.5M12 3.5v7.5A2.5 2.5 0 0 1 9.5 13.5v7M17 20.5V3.5c-2 1.2-3 3.8-3 6.8 0 1.6.9 2.7 3 2.7',
  progress: 'M5 20V13M10 20V9M15 20v-5M20 20V5',
  undo: 'M9 7 5 11l4 4M5 11h9a5 5 0 0 1 0 10h-2',
  doc: 'M14 3.5H7A1.5 1.5 0 0 0 5.5 5v14A1.5 1.5 0 0 0 7 20.5h10a1.5 1.5 0 0 0 1.5-1.5V8L14 3.5ZM14 3.5V8h4.5M9 13h6M9 16.5h6',
  photo: 'M4.5 6.5h15A1.5 1.5 0 0 1 21 8v10a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18V8a1.5 1.5 0 0 1 1.5-1.5ZM3 16l5-5 4 4 3-3 6 6M15.5 10.5h.01',
  chevron: 'M14.5 6 8.5 12l6 6',
  gear: 'M12 15.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4ZM19.4 13.5a7.6 7.6 0 0 0 0-3l2-1.6-2-3.4-2.4 1a7.7 7.7 0 0 0-2.6-1.5L14 2.5h-4l-.4 2.5A7.7 7.7 0 0 0 7 6.5l-2.4-1-2 3.4 2 1.6a7.6 7.6 0 0 0 0 3l-2 1.6 2 3.4 2.4-1a7.7 7.7 0 0 0 2.6 1.5l.4 2.5h4l.4-2.5a7.7 7.7 0 0 0 2.6-1.5l2.4 1 2-3.4Z',
  trash: 'M5 7h14M10 11v6M14 11v6M6.5 7l1 13h9l1-13M9.5 7V4.5h5V7',
  up: 'M12 19V5M6 11l6-6 6 6',
  down: 'M12 5v14M6 13l6 6 6-6',
  edit: 'M4 20h4L19 9l-4-4L4 16v4ZM13.5 6.5l4 4',
  share: 'M12 3v12M7 8l5-5 5 5M5 14v5.5h14V14',
  search: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13ZM15.5 15.5 20 20',
  star: 'M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.8L12 3.5Z',
  play: 'M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17ZM10 8.8v6.4l5.2-3.2L10 8.8Z',
} as const

export function Icon({ name, size = 22 }: { name: keyof typeof paths; size?: number }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" width={size} height={size} aria-hidden>
      <path d={paths[name]} />
    </svg>
  )
}

/* ---------- small pieces ---------- */

export function Kg({ v }: { v: number }) {
  const un = useUnits()
  return <span className="kg"><bdi className="num">{un.show(v)}</bdi><small> {un.label}</small></span>
}

export function Target({ weight, effort }: { weight: number | null; effort: string | null }) {
  if (weight != null) return <Kg v={weight} />
  return <span className="effort">{effort ?? 'משקל חופשי'}</span>
}

/** Muscle group as a small technical label, not a colour. */
export const Group = ({ label }: { label: string }) => <span className="group-tag">{label}</span>

/** A graded photo. Reveals once from the bottom edge, then stays put. */
export function Photo({ photo, className = '', eager = false }: { photo: { src: string; alt: string; focus: string }; className?: string; eager?: boolean }) {
  const [loaded, setLoaded] = useState(false)
  return (
    <div className={`photo ${className}${loaded ? ' in' : ''}`}>
      <img
        src={photo.src}
        alt={photo.alt}
        style={{ objectPosition: photo.focus }}
        loading="eager"
        fetchPriority={eager ? 'high' : 'auto'}
        decoding="async"
        onLoad={() => setLoaded(true)}
        ref={(el) => { if (el?.complete && !loaded) setLoaded(true) }}
      />
    </div>
  )
}

/* ---------- sheet: drag down to close, follows the finger 1:1 ---------- */

export function Sheet({ title, onClose, action, children }: {
  title: string
  onClose: () => void
  action?: ReactNode
  children: ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [closing, setClosing] = useState(false)
  const drag = useRef<{ y0: number; last: { y: number; t: number }[] } | null>(null)

  const close = () => {
    const el = ref.current
    if (!el) return onClose()
    setClosing(true)
    el.style.transition = 'transform 280ms cubic-bezier(0.32, 0.72, 0, 1)'
    el.style.transform = 'translateY(100%)'
    setTimeout(onClose, 260)
  }

  return (
    <div className={`scrim${closing ? ' out' : ''}`} onClick={close}>
      <div
        ref={ref}
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="sheet-handle"
          onPointerDown={(e) => {
            ;(e.target as HTMLElement).setPointerCapture(e.pointerId)
            drag.current = { y0: e.clientY, last: [{ y: e.clientY, t: e.timeStamp }] }
            if (ref.current) ref.current.style.transition = 'none'
          }}
          onPointerMove={(e) => {
            const d = drag.current
            if (!d || !ref.current) return
            const dy = e.clientY - d.y0
            // past the top edge the sheet resists instead of stopping dead
            const y = dy >= 0 ? dy : -((-dy * 0.55 * 300) / (300 + 0.55 * -dy))
            ref.current.style.transform = `translateY(${y}px)`
            d.last = [...d.last.slice(-4), { y: e.clientY, t: e.timeStamp }]
          }}
          onPointerUp={(e) => {
            const d = drag.current
            drag.current = null
            if (!d || !ref.current) return
            const a = d.last[0]
            const v = ((e.clientY - a.y) / Math.max(1, e.timeStamp - a.t)) * 1000 // px/s
            const dy = e.clientY - d.y0
            const projected = dy + ((v / 1000) * 0.998) / (1 - 0.998)
            if (projected > ref.current.offsetHeight * 0.45) return close()
            ref.current.style.transition = 'transform 420ms var(--spring)'
            ref.current.style.transform = ''
          }}
        >
          <span className="grabber" aria-hidden />
          <div className="sheet-bar">
            <button className="text-btn" onClick={close}>סגירה</button>
            <h2>{title}</h2>
            <span className="sheet-action">{action}</span>
          </div>
        </div>
        <div className="sheet-body">{children}</div>
      </div>
    </div>
  )
}

/* ---------- rest timer ---------- */

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

export function RestBar(p: { endsAt: number; total: number; next: string; msg?: { he: string } | null; onSkip: () => void; onAdd: () => void; onSub: () => void; onEnd: () => void }) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(id)
  }, [])
  const left = Math.max(0, Math.ceil((p.endsAt - now) / 1000))
  useEffect(() => { if (left === 0) p.onEnd() }, [left]) // eslint-disable-line react-hooks/exhaustive-deps
  const startLeft = Math.max(0, (p.endsAt - Date.now()) / 1000)

  return (
    <div className="rest" role="timer" aria-label={`מנוחה, נשארו ${left} שניות`}>
      <div className="rest-track" aria-hidden>
        <div key={p.endsAt} className="rest-fill" style={{ ['--from' as string]: startLeft / p.total, ['--dur' as string]: `${startLeft}s` }} />
      </div>
      <div className="rest-row">
        <div className="rest-clock">
          <span className="rest-label">מנוחה</span>
          <bdi className="rest-time">{clock(left)}</bdi>
        </div>
        <div className="rest-side">
          {p.msg && <p className="rest-msg">{p.msg.he}</p>}
          <p className="rest-next">{p.next}</p>
          <div className="rest-btns">
            <button className="rest-btn" onClick={p.onSub} aria-label="להוריד 15 שניות"><bdi dir="ltr">−15</bdi></button>
            <button className="rest-btn" onClick={p.onAdd} aria-label="להוסיף 30 שניות"><bdi dir="ltr">+30</bdi></button>
            <button className="rest-btn strong" onClick={p.onSkip}>דילוג</button>
          </div>
        </div>
      </div>
    </div>
  )
}
