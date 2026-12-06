import { useRef, useState } from 'react'
import { set, useStore, type Settings as S } from './store'
import { backup, exportHistory, readBackup, restore, type RestoreCheck } from './backup'
import { tap } from './native'
import { Icon } from './ui'
import { notifySupported, permission } from './notify'

const REST_PRESETS = [60, 90, 120, 180]

function patch(p: Partial<S>) {
  set((s) => ({ ...s, settings: { ...s.settings, ...p } }))
}

export function Settings({ onClose, children }: { onClose: () => void; children?: React.ReactNode }) {
  const st = useStore((s) => s.settings)
  const rest = useStore((s) => s.rest)
  const sound = useStore((s) => s.sound)
  const [custom, setCustom] = useState(REST_PRESETS.includes(rest) ? '' : String(rest))
  const [msg, setMsg] = useState('')
  const [check, setCheck] = useState<RestoreCheck | null>(null)
  const [busy, setBusy] = useState(false)
  const file = useRef<HTMLInputElement>(null)

  const run = async (label: string, fn: () => Promise<string>) => {
    setBusy(true); setMsg(label)
    try { setMsg(await fn()) } catch (e) { setMsg((e as Error)?.name === 'AbortError' ? 'בוטל.' : 'הפעולה לא הצליחה. נסה שוב.') }
    setBusy(false)
  }

  return (
    <div className="screen settings-screen">
      <div className="top-bar">
        <button className="link strong" onClick={() => { tap(); onClose() }}><Icon name="chevron" size={18} />חזרה</button>
      </div>
      <h1 className="st-title">הגדרות</h1>

      <section className="st-sec">
        <h2 className="section-label">פרופיל</h2>
        <label className="st-field" htmlFor="st-name">
          <span>שם (מופיע במסך הפתיחה, נשאר בטלפון)</span>
          <input id="st-name" value={st.name} maxLength={30} onChange={(e) => patch({ name: e.target.value })} placeholder="איך לקרוא לך" />
        </label>
        <div className="set-row col">
          <span>יחידות משקל</span>
          <div className="choice" role="radiogroup" aria-label="יחידות">
            {(['kg', 'lb'] as const).map((u) => (
              <button key={u} role="radio" aria-checked={st.units === u} onClick={() => { tap(); patch({ units: u }) }}>{u === 'kg' ? 'ק״ג' : 'פאונד'}</button>
            ))}
          </div>
        </div>
      </section>

      <section className="st-sec">
        <h2 className="section-label">אימון ומנוחה</h2>
        <div className="set-row col">
          <span>מנוחה בין סטים</span>
          <div className="choice" role="radiogroup" aria-label="זמן מנוחה">
            {REST_PRESETS.map((s) => (
              <button key={s} role="radio" aria-checked={rest === s} onClick={() => { tap(); setCustom(''); set((x) => ({ ...x, rest: s })) }}>
                {s < 120 ? <><bdi>{s}</bdi> שנ׳</> : <><bdi>{s / 60}</bdi> דק׳</>}
              </button>
            ))}
          </div>
          <label className="st-inline" htmlFor="st-rest">
            <span>או זמן משלך, בשניות</span>
            <input id="st-rest" inputMode="numeric" value={custom} placeholder="למשל 75"
              onChange={(e) => {
                setCustom(e.target.value)
                const v = parseInt(e.target.value, 10)
                if (v >= 10 && v <= 600) set((x) => ({ ...x, rest: v }))
              }} />
          </label>
        </div>
        <label className="set-row">
          <span>צליל כשהמנוחה נגמרת</span>
          <input type="checkbox" role="switch" className="switch" checked={sound} onChange={(e) => { tap(); set((x) => ({ ...x, sound: e.target.checked })) }} />
        </label>
        <label className="set-row">
          <span>רטט</span>
          <input type="checkbox" role="switch" className="switch" checked={st.vibration} onChange={(e) => { patch({ vibration: e.target.checked }); tap() }} />
        </label>
        <label className="set-row">
          <span className="set-row-text">פחות תנועה<small>בלי אנימציות כניסה וחגיגות. הכול עדיין עובד.</small></span>
          <input type="checkbox" role="switch" className="switch" checked={st.reduceMotion} onChange={(e) => { tap(); patch({ reduceMotion: e.target.checked }) }} />
        </label>
      </section>

      <section className="st-sec">
        <h2 className="section-label">משפטי מוטיבציה</h2>
        <div className="mode-list" role="radiogroup" aria-label="מצב מוטיבציה">
          {([
            ['normal', 'רגיל', 'משפט יומי, לפני אימון, בין סטים, במנוחה ובסיום.'],
            ['quiet', 'שקט', 'רק משפט היום וסיום אימון. בלי כלום באמצע.'],
            ['recovery', 'החלמה או פציעה', 'רק משפטים רגועים, בלי "עוד חזרה" ובלי חגיגות שיא.'],
          ] as const).map(([id, label, desc]) => (
            <button key={id} role="radio" aria-checked={st.motivation === id} className="mode" onClick={() => { tap(); patch({ motivation: id }) }}>
              <span className="mode-dot" aria-hidden />
              <span><b>{label}</b><small>{desc}</small></span>
            </button>
          ))}
        </div>
      </section>

      {children}
      <NotifySettings />

      <section className="st-sec">
        <h2 className="section-label">גיבוי ונתונים</h2>
        <p className="fine top0">כל הנתונים נשמרים רק בטלפון הזה. גיבוי יוצר קובץ אחד עם הכול, כולל תמונות, שאפשר לשלוח לעצמך בוואטסאפ או לשמור בדרייב.</p>
        <button className="set-row" disabled={busy} onClick={() => { tap(); run('מכין גיבוי…', async () => (await backup()) === 'shared' ? 'הגיבוי מוכן. בחרת לאן לשלוח אותו.' : 'קובץ הגיבוי ירד למכשיר.') }}>
          <span>גיבוי לקובץ</span><Icon name="doc" size={18} />
        </button>
        <button className="set-row" disabled={busy} onClick={() => { tap(); file.current?.click() }}>
          <span>שחזור מקובץ גיבוי</span><Icon name="undo" size={18} />
        </button>
        <input ref={file} type="file" accept="application/json,.json" hidden onChange={async (e) => {
          const f = e.target.files?.[0]; e.target.value = ''
          if (f) setCheck(await readBackup(f))
        }} />
        <button className="set-row" disabled={busy} onClick={() => { tap(); run('מכין קובץ אקסל…', async () => { const r = await exportHistory(); return `ייצאתי ${r.rows} סטים לאקסל.` }) }}>
          <span>ייצוא היסטוריית האימונים לאקסל</span><Icon name="progress" size={18} />
        </button>
        {msg && <p className="st-msg" role="status">{msg}</p>}

        {check && !check.ok && <p className="error" role="alert">{check.error}</p>}
        {check?.ok && (
          <div className="st-confirm" role="alertdialog" aria-label="אישור שחזור">
            <p>{check.summary}</p>
            <p className="fine top0">השחזור מחליף את מה שיש עכשיו בטלפון. המצב הנוכחי נשמר בצד לפני ההחלפה.</p>
            <div className="st-confirm-btns">
              <button className="go slim" onClick={() => { tap(); const c = check; setCheck(null); run('משחזר…', async () => { await restore(c.file); return 'השחזור הושלם.' }) }}>לשחזר</button>
              <button className="link" onClick={() => setCheck(null)}>ביטול</button>
            </div>
          </div>
        )}
      </section>

      <section className="st-sec">
        <h2 className="section-label">מאמן AI וקריאת תפריט</h2>
        <p className="fine top0">
          לא פעיל. כדי לקרוא תפריט מתמונה ולשאול שאלות על ההתקדמות צריך מפתח API של בינה מלאכותית, ועדיין לא הוגדר כזה.
          כל שאר האפליקציה עובדת בלעדיו.
        </p>
      </section>

      <section className="st-sec">
        <h2 className="section-label">על האפליקציה</h2>
        <p className="fine top0">הסט הבא. הצילומים מ־Pexels ברישיון חופשי. הנתונים לא נשלחים לשום שרת.</p>
      </section>
    </div>
  )
}

const NOTIFY_ITEMS: [keyof S['notify'], string, string][] = [
  ['workout', 'ביום אימון', 'בשעה שבחרת, רק בימים שיש בהם אימון בתוכנית.'],
  ['water', 'מים', 'כל שעתיים, מ־10:00 עד 20:00.'],
  ['meals', 'ארוחות', 'בוקר 8:00, צהריים 13:00, ערב 19:30.'],
  ['weekly', 'סיכום שבועי', 'מוצאי שבת ב־20:00.'],
  ['comeback', 'חזרה לאימונים', 'פעם אחת, אם עברו ארבעה ימים בלי אימון.'],
]

function NotifySettings() {
  const n = useStore((s) => s.settings.notify)
  const [msg, setMsg] = useState('')
  const supported = notifySupported()
  const toggle = async (k: keyof S['notify'], on: boolean) => {
    tap()
    if (on) {
      const p = await permission()
      if (p !== 'granted') { setMsg('הטלפון לא מאשר התראות לאפליקציה. אפשר לאשר בהגדרות הטלפון, באפליקציות, תחת "הסט הבא".'); return }
    }
    setMsg('')
    set((s) => ({ ...s, settings: { ...s.settings, notify: { ...s.settings.notify, [k]: on } } }))
  }
  return (
    <section className="st-sec">
      <h2 className="section-label">התראות</h2>
      {!supported && <p className="fine top0">התראות עובדות רק באפליקציה המותקנת בטלפון, לא בתצוגה בדפדפן.</p>}
      {NOTIFY_ITEMS.map(([k, label, desc]) => (
        <label key={k} className="set-row">
          <span className="set-row-text">{label}<small>{desc}</small></span>
          <input type="checkbox" role="switch" className="switch" disabled={!supported} checked={!!n[k]} onChange={(e) => toggle(k, e.target.checked)} />
        </label>
      ))}
      <label className="st-inline" htmlFor="st-hour">
        <span>שעת התזכורת לאימון ולחזרה</span>
        <select id="st-hour" disabled={!supported} value={n.hour} onChange={(e) => set((s) => ({ ...s, settings: { ...s.settings, notify: { ...s.settings.notify, hour: Number(e.target.value) } } }))}>
          {Array.from({ length: 17 }, (_, i) => i + 6).map((h) => <option key={h} value={h}>{`${h}:00`}</option>)}
        </select>
      </label>
      {msg && <p className="error" role="alert">{msg}</p>}
    </section>
  )
}
