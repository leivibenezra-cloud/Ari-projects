/* Weights are always stored in kilograms (that is what the coach writes).
   Pounds are a display choice only, converted at the edges. */
import { useStore, type Settings } from './store'

const LB = 2.20462

export type Units = {
  u: Settings['units']
  label: string
  /** kg -> number shown on screen */
  show: (kg: number) => number
  /** number typed on screen -> kg */
  toKg: (v: number) => number
  step: number
}

export function unitsFor(u: Settings['units']): Units {
  if (u === 'lb') {
    return {
      u, label: 'lb',
      show: (kg) => Math.round(kg * LB * 2) / 2,
      toKg: (v) => Math.round((v / LB) * 100) / 100,
      step: 5,
    }
  }
  return { u, label: 'ק״ג', show: (kg) => kg, toKg: (v) => v, step: 2.5 }
}

export function useUnits(): Units {
  const u = useStore((s) => s.settings.units)
  return unitsFor(u)
}
