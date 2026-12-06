/* All photography in one place.
   Files live in src/assets/photos (graded by photos/grade.py from photos/originals).
   To use real photos of Avi or his gym: drop a JPG with the same name into photos/originals,
   run `python3 photos/grade.py`, rebuild. Nothing else changes.
   Source: Pexels (free licence), see photos/CREDITS.md. */
import type { Day } from './model'
import { groupOf } from './model'

import open from './assets/photos/open-pullup-silhouette.webp'
import deadlift from './assets/photos/workout-strength-deadlift.webp'
import grip from './assets/photos/workout-strength-grip.webp'
import bench from './assets/photos/workout-press-bench.webp'
import pullBack from './assets/photos/workout-pull-back.webp'
import feet from './assets/photos/week-feet-bar.webp'
import chalkHand from './assets/photos/week-chalk-hand.webp'
import chalkCloud from './assets/photos/week-chalk-cloud.webp'
import pulldown from './assets/photos/week-back-pulldown.webp'
import progress from './assets/photos/progress-back-pullup.webp'
import eggs from './assets/photos/food-eggs-slate.webp'
import bowl from './assets/photos/food-bowl-black.webp'
import breakfast from './assets/photos/food-breakfast-wood.webp'
import ropes from './assets/photos/journey-ropes.webp'
import rack from './assets/photos/goals-rack.webp'

export type Photo = { src: string; alt: string; /** CSS object-position: where the subject sits */ focus: string }

export const PHOTOS = {
  open: { src: open, alt: 'מתאמן תלוי על מתח מול חלון מעונן', focus: '50% 40%' },
  progress: { src: progress, alt: 'גב של מתאמן בעליית מתח', focus: '50% 30%' },
  journey: { src: ropes, alt: 'מתאמן עם חבלי קרב, צילום נמוך', focus: '50% 45%' },
  goals: { src: rack, alt: 'מתקן משקולות באור חלון', focus: '45% 50%' },
  food: [
    { src: eggs, alt: 'צלחת ביצים, סלט ולחם מלא', focus: '62% 50%' },
    { src: bowl, alt: 'קערה של אורז, אטריות ועוף על רקע שחור', focus: '30% 50%' },
    { src: breakfast, alt: 'ארוחת בוקר על שולחן עץ כהה', focus: '50% 50%' },
  ],
} satisfies Record<string, Photo | Photo[]>

const STRENGTH: Photo[] = [
  { src: deadlift, alt: 'רגליים ומוט בדדליפט', focus: '50% 60%' },
  { src: grip, alt: 'אחיזה במוט לפני הרמה', focus: '40% 55%' },
]
const UPPER: Photo[] = [
  { src: bench, alt: 'זרוע בלחיצת חזה, תקריב', focus: '55% 45%' },
  { src: pullBack, alt: 'גב בפולי עליון', focus: '50% 35%' },
]
const DETAILS: Photo[] = [
  { src: feet, alt: 'נעליים ליד מוט טעון', focus: '40% 50%' },
  { src: chalkHand, alt: 'יד מחזיקה מגנזיום', focus: '50% 55%' },
  { src: chalkCloud, alt: 'ענן מגנזיום באור אחורי', focus: '45% 40%' },
  { src: pulldown, alt: 'גב בפולי עליון', focus: '55% 35%' },
]

/** Strength/legs days get the deadlift pictures, upper-body days the press and pull pictures.
 *  Two days of the same kind get different photos. */
export function headerFor(day: Day, days: Day[]): Photo {
  const kind = (d: Day) => {
    const g = d.exercises.map((e) => groupOf(e.name).key)
    return g.filter((k) => k === 'legs' || k === 'dead').length >= 2 ? 'strength' : 'upper'
  }
  const k = kind(day)
  const nth = days.filter((d) => kind(d) === k).findIndex((d) => d.id === day.id)
  const pool = k === 'strength' ? STRENGTH : UPPER
  return pool[Math.max(0, nth) % pool.length]
}

export const detailFor = (i: number): Photo => DETAILS[i % DETAILS.length]
