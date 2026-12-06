import { useMemo, useRef, useState } from 'react'
import type { Exercise, Program } from './model'
import { WEEKDAYS, todayKey, uid } from './model'
import { groupOf } from './model'
import { parseFile } from './parse'
import { doneThisWeek, getState, moveExercise, removeExercise, saveExercise, set, setDayNote, useStore, weekDates } from './store'
import { comparePrograms, type Change } from './compare'
import { Group, Icon, Photo, Sheet, Target, repsText, setsText, shortDate } from './ui'
import { detailFor } from './photos'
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

export function Plan({ program, onSettings }: { program: Program; onSettings: () => void }) {
  const programs = useStore((s) => s.programs)
  const [edit, setEdit] = useState<{ dayId: string; ex: Exercise } | null>(null)
  const [older, setOlder] = useState(false)
  const [compare, setCompare] = useState(false)
  const [editingDay, setEditingDay] = useState<string | null>(null)
  const [confirmDel, setConfirmDel] = useState<string | null>(null)
  const sessions = useStore((s) => s.sessions)
  const done = useMemo(() => doneThisWeek(getState(), program), [sessions, program]) // eslint-disable-line react-hooks/exhaustive-deps
  const prevProgram = programs[1] && programs[0].id === program.id ? programs[1] : null
  const changes = useMemo(() => (prevProgram ? comparePrograms(prevProgram, program) : []), [prevProgram, program])
  const changedCount = changes.reduce((a, d) => a + d.changes.length, 0)
  const week = weekOf(program.title)

  return (
    <div className="screen week">
      <div className="top-bar split">
        <ImportButton className="link strong"><Icon name="doc" size={19} />ייבוא אקסל מהמאמן</ImportButton>
        <button className="gear" aria-label="הגדרות" onClick={() => { tap(); onSettings() }}><Icon name="gear" size={22} /></button>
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

      <WeekStrip program={program} done={done} />
      {prevProgram && (
        <button className="set-row compare-row" onClick={() => { tap(); setCompare(true) }}>
          <span className="set-row-text">מה השתנה מהתוכנית הקודמת<small>{changedCount ? `${changedCount} שינויים` : 'אין שינויים במשקלים, בסטים או בתרגילים'}</small></span>
          <Icon name="chevron" size={16} />
        </button>
      )}

      {program.days.map((d, i) => {
        const isEditing = editingDay === d.id
        return (
          <section key={d.id} className={`wk-day${i % 2 ? ' flip' : ''}`}>
            <div className="wk-day-head">
              <Photo photo={detailFor(i)} className="wk-day-photo" />
              <div className="wk-day-title">
                {done[d.id] && <p className="wk-done">בוצע השבוע · <bdi>{shortDate(done[d.id])}</bdi></p>}
                <h2>{d.name}</h2>
                <p>{d.focus}</p>
                <p className="wk-day-count"><bdi>{d.exercises.length}</bdi> תרגילים · <bdi>{d.exercises.reduce((a, e) => a + e.sets, 0)}</bdi> סטים</p>
              </div>
            </div>
            {d.note && !isEditing && <p className="note coach"><span>הערת מאמן:</span> {d.note}</p>}
            <ul className={`wk-table${isEditing ? ' editing' : ''}`}>
              {d.exercises.map((e, j) => (
                <li key={e.id}>
                  {isEditing ? (
                    <div className="wk-edit-row">
                      <span className="wk-ex-name">{e.name}</span>
                      <button className="icon-btn" aria-label={`להזיז למעלה: ${e.name}`} disabled={j === 0} onClick={() => { tap(); moveExercise(program.id, d.id, e.id, -1) }}><Icon name="up" size={18} /></button>
                      <button className="icon-btn" aria-label={`להזיז למטה: ${e.name}`} disabled={j === d.exercises.length - 1} onClick={() => { tap(); moveExercise(program.id, d.id, e.id, 1) }}><Icon name="down" size={18} /></button>
                      <button className="icon-btn" aria-label={`לערוך: ${e.name}`} onClick={() => { tap(); setEdit({ dayId: d.id, ex: e }) }}><Icon name="edit" size={18} /></button>
                      {confirmDel === e.id
                        ? <button className="icon-btn danger wide" onClick={() => { tap(); removeExercise(program.id, d.id, e.id); setConfirmDel(null) }}>למחוק?</button>
                        : <button className="icon-btn" aria-label={`למחוק: ${e.name}`} onClick={() => { tap(); setConfirmDel(e.id) }}><Icon name="trash" size={18} /></button>}
                    </div>
                  ) : (
                    <button onClick={() => { tap(); setEdit({ dayId: d.id, ex: e }) }}>
                      <span className="wk-ex">
                        <span className="wk-ex-name">{e.name}</span>
                        <Group label={groupOf(e.name).label} />
                      </span>
                      <span className="wk-w"><Target weight={e.weight} effort={e.effort} /></span>
                      <span className="wk-sr">{setsText(e.sets)}<br />{repsText(e.reps)}</span>
                    </button>
                  )}
                </li>
              ))}
            </ul>
            {isEditing && (
              <div className="wk-edit-tools">
                <button className="link strong" onClick={() => { tap(); setEdit({ dayId: d.id, ex: { id: uid(), name: '', weight: null, effort: null, sets: 3, reps: '10' } }) }}>
                  <Icon name="plus" size={18} />הוספת תרגיל
                </button>
                <label className="note-edit" htmlFor={`daynote-${d.id}`}>
                  <span>הערת מאמן ליום {d.name}</span>
                  <textarea id={`daynote-${d.id}`} rows={2} defaultValue={d.note ?? ''} maxLength={300}
                    placeholder="למשל: לחמם כתפיים לפני הבנץ" onBlur={(ev) => setDayNote(program.id, d.id, ev.target.value)} />
                </label>
                <p className="fine top0">מחיקת תרגיל לא מוחקת את מה שכבר נרשם בו. ההיסטוריה וההתקדמות נשארות.</p>
              </div>
            )}
            <button className="link wk-edit-toggle" onClick={() => { tap(); setEditingDay(isEditing ? null : d.id); setConfirmDel(null) }}>
              {isEditing ? 'סיום עריכה' : <><Icon name="edit" size={16} />עריכת היום</>}
            </button>
          </section>
        )
      })}

      <section className="wk-settings">
        {programs.length > 1 && (
          <button className="set-row" onClick={() => { tap(); setOlder(true) }}>
            <span>שבועות קודמים</span>
            <span className="muted"><bdi>{programs.length - 1}</bdi></span>
          </button>
        )}
        <p className="fine">
          תוכנית חדשה: שומרים את קובץ האקסל מהוואטסאפ ולוחצים על "ייבוא אקסל מהמאמן" למעלה.
          האפליקציה מזהה שורות שמתחילות ב"יום" ושורת כותרת עם תרגיל, משקל, סטים וחזרות.
          התוכנית הקודמת וכל מה שנרשם בה נשמרים.
        </p>
      </section>

      {edit && (
        <EditSheet
          ex={edit.ex}
          onClose={() => setEdit(null)}
          onSave={(ex) => {
            if (ex.name.trim()) saveExercise(program.id, edit.dayId, ex)
            setEdit(null)
          }}
        />
      )}

      {compare && prevProgram && (
        <Sheet title="מה השתנה" onClose={() => setCompare(false)}>
          <p className="sheet-lead">{program.title}<span> מול {prevProgram.title}</span></p>
          {changes.map((d) => (
            <section key={d.day}>
              <h3 className="group-head">יום {d.day}</h3>
              {d.changes.length === 0 ? <p className="group-foot">בלי שינויים.</p> : (
                <ul className="changes">
                  {d.changes.map((c, i) => <li key={i} className={`chg ${c.kind}`}><ChangeLine c={c} /></li>)}
                </ul>
              )}
            </section>
          ))}
        </Sheet>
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
  const [err, setErr] = useState('')
  const save = () => {
    tap()
    if (!d.name.trim()) { setErr('צריך שם לתרגיל.'); return }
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
      {err && <p className="error" role="alert">{err}</p>}
      <p className="group-foot">משקל במספר נספר בק״ג. אפשר גם לכתוב עצימות, למשל "בינוני עד כשל".</p>
    </Sheet>
  )
}

function ChangeLine({ c }: { c: Change }) {
  switch (c.kind) {
    case 'up': return <><b>{c.name}</b> עלה מ־<bdi>{c.from}</bdi> ל־<bdi>{c.to}</bdi> ק״ג</>
    case 'down': return <><b>{c.name}</b> ירד מ־<bdi>{c.from}</bdi> ל־<bdi>{c.to}</bdi> ק״ג</>
    case 'volume': return <><b>{c.name}</b>: <bdi dir="ltr">{c.from}</bdi> ← <bdi dir="ltr">{c.to}</bdi></>
    case 'effort': return <><b>{c.name}</b>: {c.from} ← {c.to}</>
    case 'added': return <><b>{c.name}</b> נוסף</>
    case 'removed': return <><b>{c.name}</b> ירד מהתוכנית</>
  }
}

/** Sunday to Saturday: which days are training days, which are done, which are rest. */
function WeekStrip({ program, done }: { program: Program; done: Record<string, string> }) {
  const dates = weekDates()
  const today = todayKey()
  const planned = program.days.filter((d) => d.weekday != null)
  const doneCount = planned.filter((d) => done[d.id]).length
  const pct = planned.length ? Math.round((doneCount / planned.length) * 100) : 0
  return (
    <section className="wkstrip" aria-label="השבוע הנוכחי">
      <div className="wkstrip-row">
        {dates.map((date, i) => {
          const day = program.days.find((d) => d.weekday === i)
          const isDone = !!day && !!done[day.id]
          const past = date < today
          const state = !day ? 'rest' : isDone ? 'done' : past ? 'missed' : date === today ? 'today' : 'next'
          return (
            <div key={date} className={`wkcell c-${state}${date === today ? ' is-today' : ''}`}>
              <span className="wkcell-name" aria-hidden>{'אבגדהוש'[i]}׳</span>
              <span className="wkcell-mark" aria-hidden />
              <span className="sr">{`יום ${WEEKDAYS[i]}: ${state === 'rest' ? 'מנוחה' : state === 'done' ? 'בוצע' : state === 'missed' ? 'לא בוצע' : 'מתוכנן'}`}</span>
            </div>
          )
        })}
      </div>
      <p className="wkstrip-sum"><bdi>{pct}%</bdi><span><bdi>{doneCount}</bdi> מתוך <bdi>{planned.length}</bdi> אימונים השבוע · ימים בלי אימון בתוכנית הם ימי מנוחה</span></p>
    </section>
  )
}
