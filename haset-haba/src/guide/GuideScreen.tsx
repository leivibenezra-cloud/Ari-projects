/* "איך מבצעים?": full-screen exercise guide. Loaded on demand (React.lazy); the 3D engine is a further
   dynamic import inside, so nothing 3D is downloaded until this screen opens. */
import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { GUIDES, type Guide, type Line } from './catalog'
import type { GuideId } from './match'
import type { View, Viewer } from './viewer'
import { tap } from '../native'
import { useStore } from '../store'
import './guide.css'

type Status = { kind: 'loading'; pct: number | null } | { kind: 'ready' } | { kind: 'fallback'; why: 'no-3d' | 'failed' | 'lost' }

const SPEEDS = [{ v: 1, label: 'רגילה' }, { v: 0.5, label: 'חצי' }, { v: 0.25, label: 'רבע' }]
const VIEWS: { v: View; label: string }[] = [{ v: 'side', label: 'צד' }, { v: 'front', label: 'מלפנים' }, { v: 'angle', label: 'אלכסון' }]

const ico = {
  play: 'M8 5.5v13l11-6.5-11-6.5Z',
  pause: 'M8 5.5v13M16 5.5v13',
  restart: 'M5 12a7 7 0 1 0 2.05-4.95M5 4.5v3.5h3.5',
  muscle: 'M12 4.5a2 2 0 1 0 0 .01M7 9.5l5 1.5 5-1.5M12 11v4.5M9.5 20.5l2.5-5 2.5 5',
}
const Ico = ({ d, fill = false }: { d: string; fill?: boolean }) => (
  <svg className="icon" viewBox="0 0 24 24" width={22} height={22} aria-hidden style={fill ? { fill: 'currentColor' } : undefined}><path d={d} /></svg>
)

export default function GuideScreen({ id, onClose }: { id: GuideId; onClose: () => void }) {
  const g = GUIDES[id]
  const reduced = useStore((s) => s.settings.reduceMotion)
  const stage = useRef<HTMLDivElement>(null)
  const viewer = useRef<Viewer | null>(null)
  const bar = useRef<HTMLDivElement>(null)
  const [status, setStatus] = useState<Status>({ kind: 'loading', pct: null })
  const [playing, setPlaying] = useState(true)
  const [speed, setSpeed] = useState(1)
  const [view, setView] = useState<View>('angle')
  const [muscles, setMuscles] = useState(false)
  const [phase, setPhase] = useState(g.phases[0].id)
  const [attempt, setAttempt] = useState(0)
  const phaseRef = useRef(phase)
  // ?diag=1 in the address: live numbers on the 3D stage, for checking on a real phone
  const diag = useMemo(() => /[?&]diag=1/.test(location.search), [])

  // the page under the guide must not scroll behind it
  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = prev }
  }, [])

  useEffect(() => {
    let cancelled = false
    let v: Viewer | null = null
    setStatus({ kind: 'loading', pct: null })
    ;(async () => {
      try {
        const mod = await import('./viewer')
        if (!mod.webglAvailable()) { if (!cancelled) setStatus({ kind: 'fallback', why: 'no-3d' }); return }
        if (cancelled || !stage.current) return
        v = await mod.createViewer(stage.current, {
          url: g.model.url,
          views: g.model.views,
          initialView: view,
          reducedMotion: reduced,
          onProgress: (l, t) => { if (!cancelled && t) setStatus({ kind: 'loading', pct: Math.round((l / t) * 100) }) },
          onFrame: (t) => {
            if (bar.current) bar.current.style.transform = `scaleX(${t / g.model.duration})`
            const p = g.phases.find((x) => t >= x.from && t < x.to)?.id ?? g.phases.at(-1)!.id
            if (p !== phaseRef.current) { phaseRef.current = p; setPhase(p) }
          },
          onContextLost: () => { if (!cancelled) setStatus({ kind: 'fallback', why: 'lost' }) },
        })
        if (cancelled) { v.dispose(); return }
        viewer.current = v
        ;(window as { __guideViewer?: Viewer }).__guideViewer = v // for automated checks
        v.setSpeed(speed)
        v.setMuscles(muscles)
        setStatus({ kind: 'ready' })
        setPlaying(true)
      } catch {
        if (!cancelled) setStatus({ kind: 'fallback', why: 'failed' })
      }
    })()
    return () => {
      cancelled = true
      v?.dispose()
      viewer.current = null
      delete (window as { __guideViewer?: Viewer }).__guideViewer
    }
  }, [attempt]) // eslint-disable-line react-hooks/exhaustive-deps

  const ready = status.kind === 'ready'
  const togglePlay = () => {
    tap()
    const v = viewer.current
    if (!v) return
    if (playing) v.pause(); else v.play()
    setPlaying(!playing)
  }
  const seekPhase = (pid: string) => {
    tap()
    const p = g.phases.find((x) => x.id === pid)!
    viewer.current?.seek(p.from + 0.001)
    viewer.current?.pause()
    setPlaying(false)
    phaseRef.current = pid
    setPhase(pid)
  }
  const current = g.phases.find((p) => p.id === phase)!

  return createPortal(
    <div className="viewer guide" role="dialog" aria-modal="true" aria-label={`איך מבצעים: ${g.name}`}>
      <div className="viewer-bar">
        <button className="text-btn" onClick={() => { tap(); onClose() }}>סגירה</button>
        <span className="guide-kicker">איך מבצעים</span>
      </div>

      <div className="guide-scroll">
        <header className="guide-head">
          <h1 className="guide-title">{g.name}</h1>
          <p className="guide-sub">{g.sub} · <bdi dir="ltr">{g.nameEn}</bdi></p>
        </header>

        <div className={`guide-stage${status.kind === 'fallback' ? ' is-fallback' : ''}`}>
          <div ref={stage} className="g3d" hidden={status.kind === 'fallback'} aria-label={`הדגמה בתלת־ממד: ${g.name}. אפשר לסובב באצבע.`} role="img" />
          {status.kind === 'loading' && (
            <div className="g3d-over">
              <img className="g3d-poster" src={g.model.stills[0].src} alt="" />
              <div className="g3d-load" role="status">
                <span className="g3d-load-track"><span style={{ transform: `scaleX(${(status.pct ?? 8) / 100})` }} /></span>
                <span>טוען הדגמה{status.pct != null && <> · <bdi>{status.pct}%</bdi></>}</span>
              </div>
            </div>
          )}
          {status.kind === 'fallback' && <Fallback g={g} why={status.why} onRetry={() => { tap(); setAttempt((a) => a + 1) }} />}
          {ready && <span className="g3d-hint" aria-hidden>סיבוב באצבע</span>}
          {ready && diag && <Diag v={viewer} />}
        </div>

        {status.kind !== 'fallback' && (
          <div className="guide-controls" aria-disabled={!ready}>
            <div className="guide-transport">
              <button className="g-round main" onClick={togglePlay} disabled={!ready} aria-label={playing ? 'עצירה' : 'הפעלה'}>
                <Ico d={playing ? ico.pause : ico.play} fill={!playing} />
              </button>
              <button className="g-round" disabled={!ready} aria-label="מההתחלה" onClick={() => { tap(); viewer.current?.restart(); setPlaying(true) }}>
                <Ico d={ico.restart} />
              </button>
              <div className="g-seg" role="radiogroup" aria-label="מהירות">
                {SPEEDS.map((s) => (
                  <button key={s.v} role="radio" aria-checked={speed === s.v} disabled={!ready}
                    onClick={() => { tap(); setSpeed(s.v); viewer.current?.setSpeed(s.v) }}>{s.label}</button>
                ))}
              </div>
            </div>
            <div className="guide-row2">
              <div className="g-seg" role="radiogroup" aria-label="זווית צפייה">
                {VIEWS.map((x) => (
                  <button key={x.v} role="radio" aria-checked={view === x.v} disabled={!ready}
                    onClick={() => { tap(); setView(x.v); viewer.current?.setView(x.v) }}>{x.label}</button>
                ))}
              </div>
              <button className={`g-chip${muscles ? ' on' : ''}`} aria-pressed={muscles} disabled={!ready}
                onClick={() => { tap(); setMuscles(!muscles); viewer.current?.setMuscles(!muscles) }}>
                <Ico d={ico.muscle} />שרירים
              </button>
            </div>
            {muscles && (
              <p className="g-legend">
                <span className="g-dot main" />עיקרי: {g.muscles.main.join(', ')}
                <span className="g-dot help" />עוזרים: {g.muscles.helping.join(', ')}
              </p>
            )}
          </div>
        )}

        {status.kind !== 'fallback' && (
          <section className="guide-phases" aria-label="שלבי התנועה">
            <div className="g-time" aria-hidden><div ref={bar} className="g-time-fill" /></div>
            <ol className="g-steps">
              {g.phases.map((p) => (
                <li key={p.id}>
                  <button aria-current={p.id === phase ? 'step' : undefined} onClick={() => seekPhase(p.id)}>{p.label}</button>
                </li>
              ))}
            </ol>
            <p className="g-cue" aria-live="polite"><strong>{current.label}.</strong> {current.cue}</p>
          </section>
        )}

        <div className="guide-body">
          <Block title="איך מתחילים" lines={g.setup} />
          <Block title="ביצוע נכון" lines={g.execution} />
          <Block title="נשימה" lines={g.breathing} />
          <section className="g-block">
            <h2>שרירים עיקריים</h2>
            <p className="g-muscles"><span>עיקרי</span>{g.muscles.main.join(', ')}</p>
            <p className="g-muscles"><span>עוזרים</span>{g.muscles.helping.join(', ')}</p>
          </section>
          <Block title="טעויות נפוצות" lines={g.mistakes} />
          <Block title="בטיחות" lines={g.safety} tone="safety" />

          <details className="g-sources">
            <summary>מקורות ובדיקה</summary>
            <ol>
              {g.sources.map((s) => (
                <li key={s.id}>
                  {s.url ? <a href={s.url} target="_blank" rel="noreferrer">{s.title}</a> : s.title}
                  <span className="g-src-pub"> · {s.publisher}</span>
                  <span className="g-src-why">{s.supports}{s.note ? ` (${s.note})` : ''}</span>
                </li>
              ))}
            </ol>
            <p className="g-src-h">מה נמדד בהדגמה</p>
            <ul>{g.model.checked.map((c) => <li key={c}>{c}</li>)}</ul>
            <p className="g-credit">{g.model.credit}</p>
            <p className="g-credit">המידע כאן הוא הדרכה כללית לביצוע, לא המלצה רפואית.</p>
          </details>
        </div>
      </div>
    </div>,
    document.body,
  )
}

function Block({ title, lines, tone }: { title: string; lines: Line[]; tone?: 'safety' }) {
  return (
    <section className={`g-block${tone ? ` ${tone}` : ''}`}>
      <h2>{title}</h2>
      <ul>{lines.map((l) => <li key={l.he}>{l.he}</li>)}</ul>
    </section>
  )
}

function Fallback({ g, why, onRetry }: { g: Guide; why: 'no-3d' | 'failed' | 'lost'; onRetry: () => void }) {
  const label = useMemo(() => Object.fromEntries(g.phases.map((p) => [p.id, p])), [g])
  return (
    <div className="g-fallback">
      <p className="g-fallback-msg">
        {why === 'no-3d' ? 'הטלפון הזה לא מציג תלת־ממד. הנה שלבי התנועה בתמונות.'
          : why === 'lost' ? 'ההדגמה נעצרה כדי לשחרר זיכרון.'
          : 'לא הצלחנו לטעון את ההדגמה. בדוק את החיבור לאינטרנט.'}
        {why !== 'no-3d' && <button className="link strong" onClick={onRetry}>לנסות שוב</button>}
      </p>
      <ol className="g-stills">
        {g.model.stills.map((s) => (
          <li key={s.src}>
            <img src={s.src} alt={`${label[s.phase].label}: ${label[s.phase].cue}`} loading="lazy" decoding="async" />
            <span><strong>{label[s.phase].label}.</strong> {label[s.phase].cue}</span>
          </li>
        ))}
      </ol>
    </div>
  )
}

function Diag({ v }: { v: { current: Viewer | null } }) {
  const [t, setT] = useState('')
  useEffect(() => {
    const id = setInterval(() => {
      const s = v.current?.stats()
      if (s) setT(`${s.fps} fps · ${s.frameMs} ms · worst ${s.worstMs} ms · x${s.pixelRatio} · dpr ${window.devicePixelRatio} · ${s.gpu}`)
    }, 500)
    return () => clearInterval(id)
  }, [v])
  return <span className="g3d-diag" dir="ltr">{t}</span>
}
