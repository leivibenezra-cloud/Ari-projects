import { useCallback, useEffect, useState } from 'react'
import { App as CapApp } from '@capacitor/app'
import { Capacitor } from '@capacitor/core'
import { current, dismissProblem, getState, setRestTimer, storageProblem, useStore } from './store'
import { backup } from './backup'
import { Workout, pickDay } from './Workout'
import { PHOTOS } from './photos'
import { todayKey } from './model'
import type { Program } from './model'
import { ImportButton, Plan } from './Plan'
import { Food } from './Food'
import { Progress } from './Progress'
import { Settings } from './Settings'
import { syncReminders } from './notify'
import { Icon, Photo, RestBar } from './ui'
import { askNotifyOnce, beep, cancelRestEnd, done, scheduleRestEnd, tap } from './native'
import type { Msg } from './motivation/library'
import { daily, msgById } from './motivation/engine'
import { Line, RecordMoment } from './motivation/ui'

type Tab = 'workout' | 'plan' | 'food' | 'progress' | 'settings'
const TABS = [
  { id: 'workout', label: 'אימון', icon: 'workout' },
  { id: 'plan', label: 'השבוע', icon: 'week' },
  { id: 'food', label: 'תזונה', icon: 'food' },
  { id: 'progress', label: 'התקדמות', icon: 'progress' },
] as const

export default function App() {
  const program = useStore(current)
  const demo = useStore((s) => s.demo)
  const [tab, setTab] = useState<Tab>('workout')
  const [opening, setOpening] = useState(() => {
    try { return localStorage.getItem('haset-haba:opened') !== todayKey() } catch { return true }
  })
  const closeOpening = useCallback(() => {
    try { localStorage.setItem('haset-haba:opened', todayKey()) } catch { /* fine */ }
    setOpening(false)
    askNotifyOnce()
  }, [])
  // the rest timer lives in the store, so it survives closing the app; expired timers are dropped
  const restTimer = useStore((s) => s.restTimer)
  const rest = restTimer && restTimer.endsAt > Date.now() - 1000
    ? { ...restTimer, msg: restTimer.msgId ? msgById(restTimer.msgId) ?? null : null }
    : null
  const setRest = (r: { endsAt: number; total: number; next: string; msg: Msg | null } | null) =>
    setRestTimer(r ? { endsAt: r.endsAt, total: r.total, next: r.next, msgId: r.msg?.id } : null)
  useEffect(() => { if (restTimer && !rest) setRestTimer(null) }, [restTimer, rest])
  const problem = useStore(() => storageProblem())
  const reduceMotion = useStore((s) => s.settings.reduceMotion)
  // keep reminders in step with the settings, the program and the last workout
  const notifyCfg = useStore((s) => s.settings.notify)
  const sessionCount = useStore((s) => s.sessions.length)
  useEffect(() => { syncReminders(getState()) }, [notifyCfg, sessionCount, program?.id])
  useEffect(() => { document.documentElement.classList.toggle('reduce-motion', reduceMotion) }, [reduceMotion])
  const [from, setFrom] = useState<Tab>('workout')
  const openSettings = useCallback(() => { setFrom(tab); setTab('settings') }, [tab])
  const [record, setRecord] = useState<{ name: string; weight: number; msg: Msg | null } | null>(null)
  const closeRecord = useCallback(() => setRecord(null), [])

  const startRest = useCallback((next: string, msg: Msg | null) => {
    const total = getState().rest
    const endsAt = Date.now() + total * 1000
    setRestTimer({ endsAt, total, next, msgId: msg?.id })
    scheduleRestEnd(endsAt, next)
  }, [])

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return
    const h = CapApp.addListener('backButton', () => {
      const close = document.querySelector<HTMLButtonElement>('.sheet-bar .text-btn, .viewer-bar .text-btn')
      if (close) { close.click(); return }
      if (tab === 'settings') { setTab(from); return }
      if (tab !== 'workout') { setTab('workout'); return }
      CapApp.minimizeApp()
    })
    return () => { h.then((x) => x.remove()) }
  }, [tab, from])

  useEffect(() => { window.scrollTo(0, 0) }, [tab])

  if (!program) {
    return (
      <main className="screen first-run">
        <h1>הסט הבא</h1>
        <p>מכניסים את קובץ האקסל שהמאמן שלח, והאימון מחכה כאן מסודר לפי ימים.</p>
        <ImportButton className="primary">בחירת קובץ האקסל</ImportButton>
      </main>
    )
  }

  return (
    <>
      {opening && <Opening program={program} onDone={closeOpening} />}
      {problem && <StorageBanner problem={problem} />}
      {demo && <p className="demo-note">תצוגה לדוגמה. ההיסטוריה של השבוע שעבר מומצאת, כדי שיהיה מה לראות.</p>}
      <main className={rest ? 'with-rest' : ''}>
        {tab === 'workout' && <Workout program={program} onRest={startRest} onRecord={(name, weight, msg) => setRecord({ name, weight, msg })} />}
        {tab === 'plan' && <Plan program={program} onSettings={openSettings} />}
        {tab === 'food' && <Food />}
        {tab === 'progress' && <Progress onSettings={openSettings} />}
        {tab === 'settings' && <Settings onClose={() => setTab(from)} />}
      </main>

      {rest && (
        <RestBar
          {...rest}
          onSkip={() => { tap(); cancelRestEnd(); setRest(null) }}
          onAdd={() => {
            tap()
            const endsAt = rest.endsAt + 30000
            setRest({ ...rest, endsAt, total: rest.total + 30 })
            scheduleRestEnd(endsAt, rest.next)
          }}
          onSub={() => {
            tap()
            const endsAt = Math.max(Date.now() + 1000, rest.endsAt - 15000)
            setRest({ ...rest, endsAt })
            scheduleRestEnd(endsAt, rest.next)
          }}
          onEnd={() => {
            done()
            if (getState().sound) beep()
            cancelRestEnd()
            setRest(null)
          }}
        />
      )}

      {record && <RecordMoment {...record} onClose={closeRecord} />}

      <nav className="tab-bar" aria-label="מסכים">
        {TABS.map((t) => (
          <button key={t.id} aria-current={tab === t.id ? 'page' : undefined} onClick={() => { tap(); setTab(t.id) }}>
            <Icon name={t.icon} size={22} />
            <span>{t.label}</span>
          </button>
        ))}
      </nav>
    </>
  )
}

/** First open of the day: the campaign image and the message of the day, then today's workout.
 *  Closes on its own after 5.2 s, or on any tap. */
function Opening({ program, onDone }: { program: Program; onDone: () => void }) {
  const today = pickDay(program)
  const name = useStore((s) => s.settings.name.trim())
  const [msg, setMsg] = useState<Msg | null>(null)
  useEffect(() => { setMsg(daily()) }, [])
  useEffect(() => {
    const id = setTimeout(onDone, 5200)
    return () => clearTimeout(id)
  }, [onDone])
  return (
    <div className="opening" onClick={onDone} role="dialog" aria-label="הסט הבא">
      <Photo photo={PHOTOS.open} className="opening-photo" eager />
      <div className="opening-text">
        <p className="opening-brand"><span>הסט</span><span>הבא</span></p>
        {msg && <Line msg={msg} size="lg" />}
        <p className="opening-line">
          {name && <>{name}, </>}{today ? <>היום: יום {today.name}{today.focus && `, ${today.focus}`}</> : 'היום יום מנוחה. התוכנית מחכה.'}
        </p>
        <button className="go" onClick={onDone}>{today ? 'לאימון של היום' : 'לתוכנית'}</button>
      </div>
    </div>
  )
}

const PROBLEM_TEXT = {
  'save-failed': 'השמירה האחרונה נכשלה, כנראה שהזיכרון בטלפון מלא. מה שרשמת עדיין פה כל עוד האפליקציה פתוחה. כדאי לגבות עכשיו.',
  corrupt: 'הנתונים השמורים לא נקראו. הם לא נמחקו: שמרנו עותק בצד. אם יש לך קובץ גיבוי, אפשר לשחזר ממנו בהגדרות.',
  unavailable: 'הטלפון לא מאפשר לאפליקציה לשמור נתונים כרגע. מה שתרשום עלול לא להישמר.',
} as const

/** Never let data problems pass silently. */
function StorageBanner({ problem }: { problem: keyof typeof PROBLEM_TEXT }) {
  const [busy, setBusy] = useState(false)
  return (
    <div className="storage-banner" role="alert">
      <p>{PROBLEM_TEXT[problem]}</p>
      <div className="storage-actions">
        {problem === 'save-failed' && (
          <button className="link strong" disabled={busy} onClick={async () => { setBusy(true); try { await backup() } finally { setBusy(false) } }}>
            {busy ? 'מכין גיבוי…' : 'גיבוי עכשיו'}
          </button>
        )}
        <button className="link" onClick={dismissProblem}>הבנתי</button>
      </div>
    </div>
  )
}
