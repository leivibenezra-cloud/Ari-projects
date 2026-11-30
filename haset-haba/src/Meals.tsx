import { useEffect, useRef, useState } from 'react'
import { MEAL_SLOTS, todayKey, uid, WEEKDAYS, type Meal, type MealSlot } from './model'
import { addMeal, copyMeals, removeMeal, updateMeal, useStore, weekDates } from './store'
import { delImage, getImage, putImage, shrink } from './images'
import { tap } from './native'
import { Icon, shortDate } from './ui'

const NO_MEALS: Record<string, Meal[]> = {}

/** Daily meals by slot, a week strip with what was eaten, and copying a day so nothing is typed twice. */
export function Meals() {
  const all = useStore((s) => s.meals ?? NO_MEALS)
  const dates = weekDates()
  const today = todayKey()
  const [date, setDate] = useState(today)
  const meals = all[date] ?? []
  const prev = [...Object.keys(all)].filter((d) => d < date && (all[d]?.length ?? 0) > 0).sort().at(-1)

  return (
    <section className="meals" aria-label="הארוחות">
      <h2 className="section-label">ארוחות</h2>
      <div className="wkstrip-row meal-days" role="tablist" aria-label="יום">
        {dates.map((d, i) => {
          const list = all[d] ?? []
          const eaten = list.filter((m) => m.done).length
          return (
            <button key={d} role="tab" aria-selected={d === date} className={`wkcell meal-day${d === today ? ' is-today' : ''}`} onClick={() => { tap(); setDate(d) }}>
              <span className="wkcell-name">{'אבגדהוש'[i]}׳</span>
              <span className="meal-count">{list.length ? <bdi>{eaten}/{list.length}</bdi> : '·'}</span>
              <span className="sr">{`יום ${WEEKDAYS[i]}: ${eaten} מתוך ${list.length} ארוחות`}</span>
            </button>
          )
        })}
      </div>
      <p className="fine top0 meal-head">
        יום {WEEKDAYS[new Date(`${date}T12:00:00`).getDay()]}, <bdi>{shortDate(`${date}T12:00:00`)}</bdi>
        {meals.length > 0 && <> · נאכלו <bdi>{meals.filter((m) => m.done).length}</bdi> מתוך <bdi>{meals.length}</bdi></>}
      </p>

      {!meals.length && prev && (
        <button className="link strong" onClick={() => { tap(); copyMeals(prev, date, uid) }}>
          <Icon name="doc" size={17} />להעתיק את הארוחות מ־<bdi>{shortDate(`${prev}T12:00:00`)}</bdi>
        </button>
      )}

      {MEAL_SLOTS.map((slot) => <Slot key={slot.id} date={date} slot={slot.id} label={slot.label} meals={meals.filter((m) => m.slot === slot.id)} />)}

      <p className="fine">
        כותבים כאן מה שכתוב בתפריט של המאמן. האפליקציה לא מחשבת קלוריות או ערכים תזונתיים, ולא ממציאה אותם.
        קריאה אוטומטית של התפריט מתמונה דורשת מפתח AI, שלא הוגדר.
      </p>
    </section>
  )
}

function Slot({ date, slot, label, meals }: { date: string; slot: MealSlot; label: string; meals: Meal[] }) {
  const [text, setText] = useState('')
  const add = () => {
    if (!text.trim()) return
    tap(); addMeal(date, { id: uid(), slot, text: text.trim() }); setText('')
  }
  return (
    <div className="slot">
      <h3 className="slot-name">{label}</h3>
      <ul className="slot-list">
        {meals.map((m) => <MealRow key={m.id} date={date} meal={m} />)}
      </ul>
      <form className="slot-add" onSubmit={(e) => { e.preventDefault(); add() }}>
        <label className="sr" htmlFor={`add-${date}-${slot}`}>הוספה לארוחת {label}</label>
        <input id={`add-${date}-${slot}`} value={text} onChange={(e) => setText(e.target.value)} placeholder={`מה ב${label === 'ביניים' ? 'ארוחת ביניים' : `ארוחת ${label}`}?`} maxLength={140} />
        <button type="submit" className="icon-btn" aria-label={`להוסיף לארוחת ${label}`} disabled={!text.trim()}><Icon name="plus" size={18} /></button>
      </form>
    </div>
  )
}

function MealRow({ date, meal }: { date: string; meal: Meal }) {
  const [open, setOpen] = useState(false)
  const file = useRef<HTMLInputElement>(null)
  const photoUrl = usePhoto(meal.photo)
  return (
    <li className={`meal${meal.done ? ' done' : ''}`}>
      <div className="meal-main">
        <label className="meal-check">
          <input type="checkbox" checked={!!meal.done} onChange={(e) => { tap(); updateMeal(date, meal.id, { done: e.target.checked }) }} />
          <span>{meal.text}</span>
        </label>
        <button className="icon-btn" aria-label={`פרטים: ${meal.text}`} aria-expanded={open} onClick={() => { tap(); setOpen(!open) }}><Icon name="edit" size={16} /></button>
      </div>
      {meal.note && !open && <p className="meal-note">{meal.note}</p>}
      {photoUrl && !open && <img className="meal-photo" src={photoUrl} alt={`תמונה: ${meal.text}`} />}
      {open && (
        <div className="meal-edit">
          <label className="note-edit" htmlFor={`mn-${meal.id}`}>
            <span>הערה</span>
            <textarea id={`mn-${meal.id}`} rows={2} defaultValue={meal.note ?? ''} maxLength={200} onBlur={(e) => updateMeal(date, meal.id, { note: e.target.value.trim() || undefined })} />
          </label>
          <div className="meal-tools">
            <button className="link" onClick={() => file.current?.click()}><Icon name="photo" size={16} />{meal.photo ? 'להחליף תמונה' : 'תמונה של הארוחה'}</button>
            <button className="link danger-link" onClick={() => { tap(); if (meal.photo) delImage(meal.photo).catch(() => {}); removeMeal(date, meal.id) }}><Icon name="trash" size={16} />מחיקה</button>
          </div>
          <input ref={file} type="file" accept="image/*" hidden onChange={async (e) => {
            const f = e.target.files?.[0]; e.target.value = ''
            if (!f) return
            const id = uid()
            await putImage(id, await shrink(f))
            if (meal.photo) delImage(meal.photo).catch(() => {})
            updateMeal(date, meal.id, { photo: id })
          }} />
        </div>
      )}
    </li>
  )
}

function usePhoto(id?: string) {
  const [url, setUrl] = useState<string>()
  useEffect(() => {
    if (!id) { setUrl(undefined); return }
    let u: string | undefined
    getImage(id).then((b) => { if (b) { u = URL.createObjectURL(b); setUrl(u) } }).catch(() => {})
    return () => { if (u) URL.revokeObjectURL(u) }
  }, [id])
  return url
}
