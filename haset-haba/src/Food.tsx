import { useEffect, useRef, useState } from 'react'
import { uid } from './model'
import { delImage, getImage, putImage, shrink } from './images'
import { set, useStore } from './store'
import { tap } from './native'
import { Icon, Photo, shortDate } from './ui'
import { PHOTOS } from './photos'
import { Meals } from './Meals'

function useImageUrl(id: string) {
  const [url, setUrl] = useState<string>()
  useEffect(() => {
    let u: string | undefined
    getImage(id).then((b) => { if (b) { u = URL.createObjectURL(b); setUrl(u) } }).catch(() => {})
    return () => { if (u) URL.revokeObjectURL(u) }
  }, [id])
  return url
}

export function Food() {
  const food = useStore((s) => s.food)
  const input = useRef<HTMLInputElement>(null)
  const [view, setView] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  return (
    <div className="food">
      <header className="f-hero">
        <Photo photo={PHOTOS.food[0]} className="f-hero-photo" eager />
        <h1 className="f-title">תזונה</h1>
      </header>

      <div className="screen">
        <div className="f-intro">
          <p className="f-lede">{food[0] ? <>התפריט מהמאמן, מ־<bdi>{shortDate(food[0].addedAt)}</bdi>.</> : 'התפריט שהמאמן שולח, תמיד במקום אחד.'}</p>
          <button className="go slim" disabled={busy} onClick={() => { tap(); input.current?.click() }}>
            <Icon name="photo" size={20} />{busy ? 'שומר…' : food[0] ? 'תפריט חדש' : 'הוספת התפריט'}
          </button>
          <input
            ref={input}
            type="file"
            accept="image/*"
            hidden
            onChange={async (e) => {
              const f = e.target.files?.[0]
              e.target.value = ''
              if (!f) return
              setBusy(true)
              try {
                const id = uid()
                await putImage(id, await shrink(f))
                set((s) => ({ ...s, food: [{ id, addedAt: Date.now() }, ...s.food] }))
                setError('')
              } catch { setError('התמונה לא נשמרה. נסו שוב, או תמונה אחרת.') }
              setBusy(false)
            }}
          />
        </div>
        {error && <p className="error" role="alert">{error}</p>}

        <Meals />

        <h2 className="section-label">התפריט מהמאמן</h2>

        {!food.length && (
          <div className="f-empty">
            <Photo photo={PHOTOS.food[1]} className="f-empty-a" />
            <Photo photo={PHOTOS.food[2]} className="f-empty-b" />
            <p>כשהמאמן שולח תמונה של התפריט, שומרים אותה מהוואטסאפ ומוסיפים כאן. התפריט האחרון יופיע ראשון, בלי לחפש בצ׳אט.</p>
          </div>
        )}

        {food[0] && <Current id={food[0].id} date={food[0].addedAt} onOpen={() => { tap(); setView(food[0].id) }} />}

        {food.length > 1 && (
          <section className="f-older">
            <h2 className="section-label">תפריטים קודמים</h2>
            <div className="thumbs">
              {food.slice(1).map((f) => <Thumb key={f.id} id={f.id} date={f.addedAt} onOpen={() => { tap(); setView(f.id) }} />)}
            </div>
          </section>
        )}

        {food.length > 0 && <Photo photo={PHOTOS.food[1]} className="f-strip" />}
      </div>

      {view && <Viewer id={view} onClose={() => setView(null)} onDelete={async () => {
        await delImage(view).catch(() => {})
        set((s) => ({ ...s, food: s.food.filter((x) => x.id !== view) }))
        setView(null)
      }} />}
    </div>
  )
}

function Current({ id, date, onOpen }: { id: string; date: number; onOpen: () => void }) {
  const url = useImageUrl(id)
  return (
    <figure className="menu-plate">
      <button onClick={onOpen} aria-label="פתיחת התפריט בגדול">
        {url ? <img src={url} alt="" decoding="async" /> : <span className="menu-placeholder" />}
      </button>
      <figcaption><span>התפריט הנוכחי</span><bdi>{shortDate(date)}</bdi><span>נגיעה להגדלה</span></figcaption>
    </figure>
  )
}

function Thumb({ id, date, onOpen }: { id: string; date: number; onOpen: () => void }) {
  const url = useImageUrl(id)
  return (
    <button className="thumb" onClick={onOpen}>
      {url ? <img src={url} alt="" loading="lazy" decoding="async" /> : <span className="menu-placeholder" />}
      <bdi className="num">{shortDate(date)}</bdi>
    </button>
  )
}

function Viewer({ id, onClose, onDelete }: { id: string; onClose: () => void; onDelete: () => void }) {
  const url = useImageUrl(id)
  const [zoom, setZoom] = useState(false)
  const [confirm, setConfirm] = useState(false)
  return (
    <div className="viewer" role="dialog" aria-modal="true" aria-label="תפריט">
      <div className="viewer-bar">
        <button className="text-btn strong" onClick={onClose}>סגירה</button>
        <button className="text-btn" onClick={() => { tap(); setZoom(!zoom) }}>{zoom ? 'הקטנה' : 'הגדלה'}</button>
        {confirm
          ? <button className="text-btn danger" onClick={onDelete}>למחוק את התפריט?</button>
          : <button className="text-btn" onClick={() => setConfirm(true)}>מחיקה</button>}
      </div>
      <div className="viewer-scroll">
        {url && <img src={url} alt="תפריט" style={{ width: zoom ? '240%' : '100%' }} />}
      </div>
    </div>
  )
}
