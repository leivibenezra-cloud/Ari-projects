import { useRef, useState } from 'react'
import type { Exercise, Program } from './model'
import { groupOf } from './model'
import { parseFile } from './parse'
import { set, useStore } from './store'
import { Group, Icon, Photo, Sheet, Target, repsText, setsText, shortDate } from './ui'
import { detailFor } from './photos'
import { setRecovery } from './motivation/engine'
import { tap } from './native'

const weekOf = (t: string) => t.match(/שבוע\s*(\d+)/)?.[1]
const withoutWeek = (t: string) => t.replace(/שבוע\s*\d+/, '').trim()

/** Picks the coach's Excel and shows what was found before saving it. */
export function ImportButton({ children, className }: { children: React.ReactNode; className: string }) {
  const input = useRef<HTMLInputElement>(null)
  const [preview, setPreview] = useState<{ program: Program; warnings: string[] } | null>(null)
  const [error, setError] = useState('')

  return (
    <>
      <button className={className} onClick={() => { tap(); input.current?.click() }}>{children}</button>
      <input
        ref={input}
        type="file"
        hidden
        accept=".xlsx,.xls,.csv,.ods,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
        onChange={async (e) => {
          const f = e.target.files?.[0]
          e.target.value = ''
          if (!f) return
          try { setPreview(await parseFile(f)); setError('') } catch { setError('הקובץ לא נפתח. צריך קובץ אקסל (xlsx) כמו זה שהמאמן שולח.') }
        }}
      />
      {error && <p className="error" role="alert">{error}</p>}
      {preview && (
        <Sheet
          title="התוכנית מהקובץ"
          onClose={() => setPreview(null)}
          action={preview.program.days.length > 0 && (
            <button className="text-btn strong" onClick={() => {
              tap()
              set((s) => ({ ...s, programs: [preview.program, ...s.programs] }))
              setPreview(null)
            }}>שמירה</button>
          )}
        >
          <p className="sheet-lead">
            {weekOf(preview.program.title) ? <>שבוע <bdi className="num">{weekOf(preview.program.title)}</bdi></> : preview.program.title}
            {preview.program.owner && <span> · {preview.program.owner}</span>}
          </p>
          {preview.warnings.map((w, i) => <p key={i} className="warn">{w}</p>)}
          {preview.program.days.map((d) => (
            <section key={d.id}>
              <h3 className="group-head">יום {d.name}{d.focus && ` · ${d.focus}`}</h3>
              <ul className="group">
                {d.exercises.map((e) => (
                  <li key={e.id} className="row static">
                    <span className="row-text"><span className="row-title">{e.name}</span></span>
                    <span className="row-trail"><Target weight={e.weight} effort={e.effort} /></span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
          {preview.program.days.length > 0 && (
            <button className="primary" onClick={() => {
              tap()
              set((s) => ({ ...s, programs: [preview.program, ...s.programs] }))
              setPreview(null)
            }}>זאת התוכנית של השבוע</button>
          )}
        </Sheet>
      )}
    </>
  )
}

export function Plan({ program }: { program: Program }) {
  const programs = useStore((s) => s.programs)
  const rest = useStore((s) => s.rest)
  const sound = useStore((s) => s.sound)
  const recovery = useStore((s) => s.motivation?.recovery ?? false)
  const [edit, setEdit] = useState<{ dayId: string; ex: Exercise } | null>(null)
  const [older, setOlder] = useState(false)
  const week = weekOf(program.title)

  return (
    <div className="screen week">
      <div className="top-bar">
        <ImportButton className="link strong"><Icon name="doc" size={19} />ייבוא אקסל מהמאמן</ImportButton>
      </div>
      <header className="wk-head">
        {week ? (
          <h1 className="wk-title"><span>שבוע</span><bdi>{week.padStart(2, '0')}</bdi></h1>
        ) : <h1 className="wk-title"><span>{program.title}</span></h1>}
        <p className="wk-meta">
          {[week ? withoutWeek(program.title) : '', program.owner].filter(Boolean).map((x) => <span key={x}>{x}</span>)}
          <span>נכנסה ב־<bdi>{shortDate(program.importedAt)}</bdi></span>
          <span><bdi>{program.days.length}</bdi> ימי אימון</span>
        </p>
      </header>

      {program.days.map((d, i) => (
        <section key={d.id} className={`wk-day${i % 2 ? ' flip' : ''}`}>
          <div className="wk-day-head">
            <Photo photo={detailFor(i)} className="wk-day-photo" />
            <div className="wk-day-title">
              <h2>{d.name}</h2>
              <p>{d.focus}</p>
              <p className="wk-day-count"><bdi>{d.exercises.length}</bdi> תרגילים · <bdi>{d.exercises.reduce((a, e) => a + e.sets, 0)}</bdi> סטים</p>
            </div>
          </div>
          <ul className="wk-table">
            {d.exercises.map((e) => (
              <li key={e.id}>
                <button onClick={() => { tap(); setEdit({ dayId: d.id, ex: e }) }}>
                  <span className="wk-ex">
                    <span className="wk-ex-name">{e.name}</span>
                    <Group label={groupOf(e.name).label} />
                  </span>
                  <span className="wk-w"><Target weight={e.weight} effort={e.effort} /></span>
                  <span className="wk-sr">{setsText(e.sets)}<br />{repsText(e.reps)}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <section className="wk-settings">
        <h2 className="section-label">הגדרות</h2>
        {programs.length > 1 && (
          <button className="set-row" onClick={() => { tap(); setOlder(true) }}>
            <span>שבועות קודמים</span>
            <span className="muted"><bdi>{programs.length - 1}</bdi></span>
          </button>
        )}
        <div className="set-row col">
          <span>מנוחה בין סטים</span>
          <div className="choice" role="radiogroup" aria-label="זמן מנוחה">
            {[60, 90, 120, 180].map((s) => (
              <button key={s} role="radio" aria-checked={rest === s} onClick={() => { tap(); set((x) => ({ ...x, rest: s })) }}>
                {s < 120 ? <><bdi>{s}</bdi> שנ׳</> : <><bdi>{s / 60}</bdi> דק׳</>}
              </button>
            ))}
          </div>
        </div>
        <label className="set-row">
          <span>צליל כשהמנוחה נגמרת</span>
          <input type="checkbox" role="switch" className="switch" checked={sound} onChange={(e) => { tap(); set((x) => ({ ...x, sound: e.target.checked })) }} />
        </label>
        <label className="set-row">
          <span className="set-row-text">
            מצב החלמה או פציעה
            <small>רק משפטים רגועים, בלי "עוד חזרה" ובלי חגיגות שיא. מתאים לימים שהגוף צריך זהירות.</small>
          </span>
          <input type="checkbox" role="switch" className="switch" checked={recovery} onChange={(e) => { tap(); setRecovery(e.target.checked) }} />
        </label>
        <p className="fine">
          תוכנית חדשה: שומרים את קובץ האקסל מהוואטסאפ ולוחצים על "ייבוא אקסל מהמאמן" למעלה.
          האפליקציה מזהה שורות שמתחילות ב"יום" ושורת כותרת עם תרגיל, משקל, סטים וחזרות.
        </p>
      </section>

      {edit && (
        <EditSheet
          ex={edit.ex}
          onClose={() => setEdit(null)}
          onSave={(ex) => {
            set((s) => ({
              ...s,
              programs: s.programs.map((p) => p.id !== program.id ? p : {
                ...p,
                days: p.days.map((d) => d.id !== edit.dayId ? d : { ...d, exercises: d.exercises.map((x) => (x.id === ex.id ? ex : x)) }),
              }),
            }))
            setEdit(null)
          }}
        />
      )}

      {older && (
        <Sheet title="שבועות קודמים" onClose={() => setOlder(false)}>
          <ul className="group">
            {programs.map((p, i) => (
              <li key={p.id} className="row static">
                <span className="row-text">
                  <span className="row-title">{weekOf(p.title) ? `שבוע ${weekOf(p.title)}` : p.title}</span>
                  <span className="row-sub">נכנסה ב־<bdi className="num">{shortDate(p.importedAt)}</bdi></span>
                </span>
                {i === 0 ? <span className="row-trail muted">התוכנית הנוכחית</span> : (
                  <button className="text-btn strong" onClick={() => {
                    tap()
                    set((s) => ({ ...s, programs: [p, ...s.programs.filter((x) => x.id !== p.id)] }))
                    setOlder(false)
                  }}>לחזור אליה</button>
                )}
              </li>
            ))}
          </ul>
        </Sheet>
      )}
    </div>
  )
}

function EditSheet({ ex, onClose, onSave }: { ex: Exercise; onClose: () => void; onSave: (e: Exercise) => void }) {
  const [d, setD] = useState({
    name: ex.name,
    weight: ex.weight != null ? String(ex.weight) : ex.effort ?? '',
    sets: String(ex.sets),
    reps: ex.reps,
    note: ex.note ?? '',
  })
  const save = () => {
    tap()
    const numeric = /^\s*\d+([.,]\d+)?\s*$/.test(d.weight)
    onSave({
      ...ex,
      name: d.name.trim() || ex.name,
      weight: numeric ? parseFloat(d.weight.replace(',', '.')) : null,
      effort: numeric ? null : d.weight.trim() || null,
      sets: Math.max(1, Math.min(12, parseInt(d.sets, 10) || ex.sets)),
      reps: d.reps.trim() || ex.reps,
      note: d.note.trim() || undefined,
    })
  }
  const field = (k: keyof typeof d, label: string, mode?: 'decimal' | 'numeric') => (
    <label className="field" htmlFor={`f-${k}`}>
      <span>{label}</span>
      <input id={`f-${k}`} value={d[k]} inputMode={mode} onChange={(e) => setD({ ...d, [k]: e.target.value })} />
    </label>
  )
  return (
    <Sheet title="עריכת תרגיל" onClose={onClose} action={<button className="text-btn strong" onClick={save}>שמירה</button>}>
      <div className="group fields">
        {field('name', 'תרגיל')}
        {field('weight', 'משקל או עצימות')}
        {field('sets', 'סטים', 'numeric')}
        {field('reps', 'חזרות')}
        {field('note', 'הערה')}
      </div>
      <p className="group-foot">משקל במספר נספר בק״ג. אפשר גם לכתוב עצימות, למשל "בינוני עד כשל".</p>
    </Sheet>
  )
}
