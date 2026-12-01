import { Suspense, lazy, memo, useEffect, useMemo, useRef, useState } from 'react'
import type { Day, Exercise, Program, SetLog } from './model'
import { groupOf } from './model'
import { bestBefore, editSet, getState, historyOf, lastNote, logSet, sessionFor, setExerciseNote, undoSet, useStore } from './store'
import { tap } from './native'
import { headerFor } from './photos'
import { Group, Icon, Kg, Photo, Sheet, ago, repsText, setsText } from './ui'
import { useUnits } from './units'
import { todayKey } from './model'
import type { Msg } from './motivation/library'
import { ackMissed, pick, pickMood, setRecovery } from './motivation/engine'
import { MOOD_LABEL, type Mood } from './motivation/library'
import { Line, missedDay, useMoment } from './motivation/ui'
import { guideFor } from './guide/match'

// the guide screen and its 3D engine load only when someone taps "איך מבצעים?"
const GuideScreen = lazy(() => import('./guide/GuideScreen'))

export function pickDay(p: Program): Day | null {
  const wd = new Date().getDay()
  return p.days.find((d) => d.weekday === wd) ?? null
}

const two = (n: number) => String(n).padStart(2, '0')

/** One full-screen record moment per day, across tab switches. */
let recordDay = ''
const weekOf = (t: string) => t.match(/שבוע\s*(\d+)/)?.[1]

export function Workout({ program, onRest, onRecord }: {
  program: Program
  onRest: (next: string, msg: Msg | null) => void
  onRecord: (name: string, weight: number, msg: Msg | null) => void
}) {
  const todays = pickDay(program)
  const [dayId, setDayId] = useState(todays?.id ?? program.days[0]?.id)
  useEffect(() => { setDayId(pickDay(program)?.id ?? program.days[0]?.id) }, [program.id]) // eslint-disable-line react-hooks/exhaustive-deps
  const day = program.days.find((d) => d.id === dayId) ?? program.days[0]
  const session = useStore((s) => (day ? sessionFor(s, program.id, day.id) : undefined))
  const [open, setOpen] = useState<string | null>(null)
  const sessions = useStore((s) => s.sessions)
  const mot = useStore((s) => s.motivation)
  const mode = useStore((s) => s.settings.motivation)
  const recovery = mode === 'recovery'
  const quiet = mode === 'quiet'
  // in quiet mode nothing is said mid-workout; picks made in event handlers go through this
  const say = (ctx: Parameters<typeof pick>[0], salt: string) => (quiet ? null : pick(ctx, salt))
  const started = !!session && Object.values(session.sets).some((x) => x.length)
  // coach in the pocket: one line before the first set, a quiet note after a missed day
  const startMsg = useMoment('start', day?.id ?? '', !!day && !started)
  const missed = useMemo(() => missedDay(program, sessions), [program, sessions])
  const showMissed = !!missed && mot?.missedAck !== todayKey() && !started
  const missedMsg = useMoment('missed', missed ?? '', showMissed)

  if (!day) return null
  const doneOf = (e: Exercise) => session?.sets[e.id]?.length ?? 0
  const finished = day.exercises.filter((e) => doneOf(e) >= e.sets).length
  const active = open ?? day.exercises.find((e) => doneOf(e) < e.sets)?.id ?? null
  const total = day.exercises.length
  const week = weekOf(program.title)

  const nextLabel = (after: Exercise) => {
    const n = doneOf(after) + 1
    if (n < after.sets) return `סט ${n + 1} מתוך ${after.sets}, ${after.name}`
    const nx = day.exercises.find((e) => e.id !== after.id && doneOf(e) < e.sets)
    return nx ? `אחר כך: ${nx.name}` : 'זה היה הסט האחרון להיום'
  }

  return (
    <div className="workout">
      <header className="w-hero">
        <Photo key={day.id} photo={headerFor(day, program.days)} className="w-hero-photo" eager />
        <p className="w-hero-meta">
          <span>{week ? <>שבוע <bdi>{two(Number(week))}</bdi></> : program.title}</span>
          <span>{todays?.id === day.id ? 'האימון של היום' : 'אימון'}</span>
        </p>
        <h1 className="w-day" key={`t-${day.id}`}>{day.name}</h1>
        <p className="w-focus">{day.focus || program.title}</p>
        {startMsg && <p className="w-start" key={startMsg.id}>{startMsg.he}</p>}
      </header>

      <div className="w-sub">
        <div className="day-tabs" role="tablist" aria-label="יום אימון">
          {program.days.map((d) => (
            <button
              key={d.id}
              role="tab"
              aria-selected={d.id === day.id}
              onClick={() => { tap(); setDayId(d.id); setOpen(null) }}
            >
              {d.name}
              {d.id === todays?.id && <span className="sr">, היום</span>}
            </button>
          ))}
        </div>
        <nav className="jump" aria-label="מעבר מהיר בין תרגילים">
          <span className="jump-row">
            {day.exercises.map((e, i) => {
              const st = doneOf(e) >= e.sets ? 'on' : e.id === active ? 'now' : doneOf(e) > 0 ? 'part' : ''
              return (
                <button
                  key={e.id}
                  className={st}
                  aria-current={e.id === active ? 'step' : undefined}
                  aria-label={`תרגיל ${i + 1}: ${e.name}${st === 'on' ? ', בוצע' : ''}`}
                  onClick={() => { tap(); setOpen(e.id) }}
                ><bdi>{i + 1}</bdi></button>
              )
            })}
          </span>
          <span className="jump-label">
            <bdi>{Math.round((day.exercises.reduce((a, e) => a + Math.min(doneOf(e), e.sets), 0) / Math.max(1, day.exercises.reduce((a, e) => a + e.sets, 0))) * 100)}%</bdi>
            <small><bdi>{finished}</bdi>/<bdi>{total}</bdi></small>
          </span>
        </nav>
      </div>

      {!started && mode !== 'quiet' && <MoodPicker recovery={recovery} />}

      {day.note && <p className="note coach day-note"><span>הערת מאמן:</span> {day.note}</p>}

      {finished === total && <Summary day={day} sets={session?.sets ?? {}} />}

      {showMissed && missedMsg && (
        <section className="missed" aria-label="אימון שפוספס">
          <p className="missed-title">יום {missed} עבר בלי אימון.</p>
          <Line msg={missedMsg} size="sm" />
          <button className="link strong" onClick={() => { tap(); ackMissed() }}>חוזרים לתוכנית</button>
        </section>
      )}

      <ol className="ex-list">
        {day.exercises.map((e, i) => (
          <ExerciseRow
            key={e.id}
            ex={e}
            index={i + 1}
            total={total}
            logs={session?.sets[e.id]}
            open={active === e.id}
            onToggle={() => { tap(); setOpen(active === e.id ? '' : e.id) }}
            onLog={(log) => {
              const label = nextLabel(e)
              // personal record: heavier than anything logged before for this exercise and rep target
              const hadHistory = historyOf(getState(), e.name, e.reps).length > 0
              const best = Math.max(bestBefore(getState(), e.name, e.reps), ...(session?.sets[e.id] ?? []).map((x) => x.w ?? 0))
              const isRecord = !recovery && log.w != null && hadHistory && log.w > best
              logSet(program.id, day.id, e.id, log)
              const left = e.sets - doneOf(e) - 1
              if (left <= 0) setOpen(null)
              let bandMsg: Msg | null = null
              if (isRecord && recordDay !== todayKey()) {
                recordDay = todayKey()
                onRecord(e.name, log.w!, say('pr', e.id))
              } else if (isRecord) bandMsg = say('pr', e.id)
              if (left > 0 || day.exercises.some((x) => x.id !== e.id && doneOf(x) < x.sets)) {
                onRest(label, bandMsg ?? say(left <= 0 ? 'exercise' : 'rest', `${e.id}-${left}`))
              }
            }}
            onUndo={() => { tap(); undoSet(program.id, day.id, e.id) }}
            onEdit={(i, patch) => editSet(program.id, day.id, e.id, i, patch)}
            note={session?.notes?.[e.id] ?? ''}
            onNote={(t) => setExerciseNote(program.id, day.id, e.id, t)}
          />
        ))}
      </ol>
    </div>
  )
}

const ExerciseRow = memo(function ExerciseRow(props: {
  ex: Exercise
  index: number
  total: number
  logs?: SetLog[]
  open: boolean
  onToggle: () => void
  onLog: (l: SetLog) => void
  onUndo: () => void
  onEdit: (index: number, patch: Partial<SetLog>) => void
  note: string
  onNote: (text: string) => void
}) {
  const { ex, logs = [], open } = props
  const g = groupOf(ex.name)
  const un = useUnits()
  const done = logs.length
  const complete = done >= ex.sets
  const last = useMemo(() => historyOf(getState(), ex.name, ex.reps)[0], [ex.name, ex.reps])
  const lastW = logs.at(-1)?.w ?? ex.weight ?? last?.sets.at(-1)?.w ?? null
  const [w, setW] = useState<number | null>(lastW)
  const [r, setR] = useState(ex.reps.split('-').at(-1) ?? ex.reps)
  useEffect(() => { setW(lastW) }, [lastW])

  const log = () => { tap(); props.onLog({ w, r: r || ex.reps, t: Date.now() }) }
  const best = useMemo(() => bestBefore(getState(), ex.name, ex.reps), [ex.name, ex.reps])
  const prevNote = useMemo(() => lastNote(getState(), ex.name, ex.reps), [ex.name, ex.reps])
  const [editing, setEditing] = useState<number | null>(null)
  const [noteOpen, setNoteOpen] = useState(false)
  const guide = useMemo(() => guideFor(ex.name), [ex.name])
  const [guideOpen, setGuideOpen] = useState(false)
  // a set is a record if it beat everything before today and every earlier set today
  const isRecordSet = (i: number) => {
    const wv = logs[i]?.w
    if (wv == null || best <= 0) return false
    return wv > Math.max(best, ...logs.slice(0, i).map((x) => x.w ?? 0))
  }

  // a line when the exercise starts, a short push between sets
  const setMsg = useMoment(done === 0 ? 'exstart' : 'set', `${ex.id}-${done}`, open && !complete)

  // when this exercise becomes the current one later on, bring it into thumb reach
  const ref = useRef<HTMLLIElement>(null)
  const mounted = useRef(false)
  useEffect(() => {
    if (open && mounted.current) ref.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    mounted.current = true
  }, [open])

  if (!open) {
    return (
      <li className={`ex-line${complete ? ' complete' : ''}`}>
        <button onClick={props.onToggle} aria-expanded={false}>
          <bdi className="ex-line-n">{two(props.index)}</bdi>
          <span className="ex-line-text">
            <span className="ex-line-name">{ex.name}</span>
            <span className="ex-line-meta">
              {ex.weight != null ? <Kg v={ex.weight} /> : ex.effort ?? 'משקל חופשי'} · {setsText(ex.sets)} · {repsText(ex.reps)}
            </span>
          </span>
          <span className="ex-line-state">
            {complete ? <span className="done-word">בוצע</span> : <bdi dir="ltr">{done}/{ex.sets}</bdi>}
          </span>
        </button>
      </li>
    )
  }

  return (
    <li className="ex-now" ref={ref}>
      <button className="ex-now-head" onClick={props.onToggle} aria-expanded>
        <h2 className="ex-now-name">{ex.name}</h2>
        <span className="ex-now-count"><bdi>{two(props.index)}</bdi><span>/<bdi>{two(props.total)}</bdi></span></span>
      </button>

      <div className="ex-now-target">
        {ex.weight != null
          ? <p className="big-weight"><bdi>{un.show(w ?? ex.weight)}</bdi><small>{un.label}</small></p>
          : <p className="big-effort">{ex.effort ?? 'משקל חופשי'}</p>}
        <p className="ex-now-plan"><Group label={g.label} /><br />{setsText(ex.sets)}<br />{repsText(ex.reps)}</p>
      </div>

      <div className="sets" aria-label="סטים">
        {Array.from({ length: ex.sets }, (_, i) => {
          const l = logs[i]
          const next = i === done && !complete
          return (
            <button
              key={i}
              className={`set${l ? ' on' : ''}${next ? ' next' : ''}${l && isRecordSet(i) ? ' record' : ''}`}
              disabled={!next && !l}
              onClick={() => (l ? (tap(), setEditing(i)) : log())}
              aria-label={l ? `סט ${i + 1}: ${l.r} חזרות${l.w != null ? ` ב־${un.show(l.w)} ${un.label}` : ''}. נגיעה לעריכה` : `סט ${i + 1}`}
            >
              <bdi className="set-n">{i + 1}</bdi>
              {l && <bdi className="set-did" dir="ltr">{l.w != null ? `${un.show(l.w)}×${l.r}` : `×${l.r}`}</bdi>}
              {l && isRecordSet(i) && <span className="set-rec">שיא</span>}
            </button>
          )
        })}
      </div>

      {!complete && (
        <>
          <div className="steppers">
            <Stepper label={`משקל, ${un.label}`} value={w != null ? un.show(w) : null} step={un.step} onChange={(v) => setW(v != null ? un.toKg(v) : null)} placeholder="—" />
            <Stepper label="חזרות" value={Number(r) || null} step={1} onChange={(v) => setR(String(v ?? ''))} placeholder={ex.reps} />
          </div>
          <button className="go" onClick={log}>
            סיימתי סט <bdi>{done + 1}</bdi>
            <span className="go-of">מתוך <bdi>{ex.sets}</bdi></span>
          </button>
        </>
      )}

      {setMsg && <p className="ex-now-push" key={setMsg.id}>{setMsg.he}</p>}

      <div className="ex-now-foot">
        <p>
          {last ? <>בפעם הקודמת, {ago(last.date)}: {last.sets.map((s, i) => (
            <bdi key={i} className="prev-set" dir="ltr">{s.w != null ? `${un.show(s.w)}×${s.r}` : `×${s.r}`}</bdi>
          ))}</> : 'אין עדיין אימון קודם בתרגיל הזה.'}
        </p>
        <span className="foot-btns">
          {guide?.confidence === 'high' && (
            <button className="link strong" onClick={() => { tap(); setGuideOpen(true) }}><Icon name="play" size={16} />איך מבצעים?</button>
          )}
          <button className="link" onClick={() => { tap(); setNoteOpen((v) => !v) }}><Icon name="edit" size={16} />{props.note ? 'ההערה שלי' : 'הערה'}</button>
          {done > 0 && <button className="link" onClick={props.onUndo}><Icon name="undo" size={16} />ביטול הסט האחרון</button>}
        </span>
      </div>
      {ex.note && <p className="note"><span>מהמאמן:</span> {ex.note}</p>}
      {prevNote && !noteOpen && <p className="note mine"><span>כתבת {ago(prevNote.date)}:</span> {prevNote.text}</p>}
      {noteOpen && (
        <label className="note-edit" htmlFor={`note-${ex.id}`}>
          <span>הערה שלי לתרגיל הזה (תופיע לי בפעם הבאה)</span>
          <textarea id={`note-${ex.id}`} rows={2} defaultValue={props.note} maxLength={240}
            placeholder="למשל: אחיזה רחבה יותר, הכתף הימנית מרגישה"
            onBlur={(e) => props.onNote(e.target.value)} />
        </label>
      )}
      {guideOpen && guide && (
        <Suspense fallback={null}>
          <GuideScreen id={guide.id} onClose={() => setGuideOpen(false)} />
        </Suspense>
      )}
      {editing != null && logs[editing] && (
        <SetEditor
          index={editing}
          log={logs[editing]}
          onClose={() => setEditing(null)}
          onSave={(patch) => { props.onEdit(editing, patch); setEditing(null) }}
        />
      )}
    </li>
  )
})

function Stepper(p: { label: string; value: number | null; step: number; onChange: (v: number | null) => void; placeholder: string }) {
  const bump = (d: number) => { tap(); p.onChange(Math.max(0, Math.round(((p.value ?? 0) + d) * 10) / 10)) }
  return (
    <div className="stepper">
      <button type="button" className="step" aria-label={`פחות, ${p.label}`} onClick={() => bump(-p.step)}><Icon name="minus" size={22} /></button>
      <label className="step-mid">
        <input
          inputMode="decimal"
          value={p.value ?? ''}
          placeholder={p.placeholder}
          onChange={(e) => {
            const v = parseFloat(e.target.value.replace(',', '.'))
            p.onChange(Number.isFinite(v) ? v : null)
          }}
        />
        <span>{p.label}</span>
      </label>
      <button type="button" className="step" aria-label={`יותר, ${p.label}`} onClick={() => bump(p.step)}><Icon name="plus" size={22} /></button>
    </div>
  )
}

function Summary({ day, sets }: { day: Day; sets: Record<string, SetLog[]> }) {
  const msg = useMoment('workout', day.id)
  const un = useUnits()
  const all = Object.values(sets).flat()
  const tonnage = all.reduce((a, s) => a + (s.w ?? 0) * (parseInt(s.r, 10) || 0), 0)
  const mins = all.length > 1 ? Math.round((Math.max(...all.map((s) => s.t)) - Math.min(...all.map((s) => s.t))) / 60000) : 0
  return (
    <section className="finished">
      <p className="finished-title">יום {day.name} מאחוריך.</p>
      <p className="finished-big"><bdi>{Math.round(un.show(tonnage)).toLocaleString('he-IL')}</bdi><small>{un.label} הורמו היום</small></p>
      <p className="finished-row">
        <span><bdi>{all.length}</bdi> סטים</span>
        <span><bdi>{mins}</bdi> דקות מהסט הראשון לאחרון</span>
      </p>
      <p className="finished-note">משקל כפול חזרות, מכל הסטים שסימנת.</p>
      {msg && <Line msg={msg} size="lg" />}
    </section>
  )
}

/** Fix a set after the fact: weight and reps change, the original time stays. */
function SetEditor({ index, log, onClose, onSave }: { index: number; log: SetLog; onClose: () => void; onSave: (p: Partial<SetLog>) => void }) {
  const un = useUnits()
  const [w, setW] = useState<number | null>(log.w)
  const [r, setR] = useState<number | null>(parseInt(log.r, 10) || null)
  const save = () => { tap(); onSave({ w, r: r != null ? String(r) : log.r }) }
  return (
    <Sheet title={`תיקון סט ${index + 1}`} onClose={onClose} action={<button className="text-btn strong" onClick={save}>שמירה</button>}>
      <p className="group-foot">נרשם ב־<bdi>{new Date(log.t).toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' })}</bdi>. השעה נשארת כמו שהיא.</p>
      <div className="steppers sheet-steppers">
        <Stepper label={`משקל, ${un.label}`} value={w != null ? un.show(w) : null} step={un.step} onChange={(v) => setW(v != null ? un.toKg(v) : null)} placeholder="—" />
        <Stepper label="חזרות" value={r} step={1} onChange={setR} placeholder={log.r} />
      </div>
      <button className="primary" onClick={save}>שמירת התיקון</button>
    </Sheet>
  )
}

/** "How do you arrive today?" One tap, one fitting line. Pain always gets the safety line. */
function MoodPicker({ recovery }: { recovery: boolean }) {
  const [mood, setMood] = useState<Mood | null>(null)
  const [msg, setMsg] = useState<Msg | null>(null)
  return (
    <section className="mood" aria-label="איך אתה מגיע היום">
      <p className="mood-q">איך אתה מגיע היום?</p>
      <div className="lib-chips" role="group">
        {(Object.keys(MOOD_LABEL) as Mood[]).map((m) => (
          <button key={m} aria-pressed={mood === m} onClick={() => { tap(); setMood(m); setMsg(pickMood(m)) }}>{MOOD_LABEL[m]}</button>
        ))}
      </div>
      {msg && <Line msg={msg} size="md" />}
      {mood === 'pain' && !recovery && (
        <button className="link strong" onClick={() => { tap(); setRecovery(true) }}>להעביר למצב החלמה</button>
      )}
      {mood === 'pain' && recovery && <p className="fine top0">מצב החלמה פעיל. רק משפטים רגועים, בלי חגיגות שיא.</p>}
    </section>
  )
}
