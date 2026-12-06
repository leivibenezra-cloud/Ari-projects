/* Optional reminders. All off by default; each one is a switch in settings.
   Everything is scheduled on the phone (local notifications), nothing goes through a server.
   On the web preview they are not available, and the settings say so. */
import { Capacitor } from '@capacitor/core'
import { LocalNotifications, type LocalNotificationSchema } from '@capacitor/local-notifications'
import type { Program } from './model'
import type { State } from './store'

export const notifySupported = () => Capacitor.isNativePlatform()

const RANGE = { workout: 8100, water: 8200, meals: 8300, weekly: 8400, comeback: 8500 }
const WATER_HOURS = [10, 12, 14, 16, 18, 20]
const MEAL_TIMES: [number, number, string][] = [[8, 0, 'ארוחת בוקר'], [13, 0, 'ארוחת צהריים'], [19, 30, 'ארוחת ערב']]

export async function permission(): Promise<'granted' | 'denied' | 'prompt'> {
  if (!notifySupported()) return 'denied'
  const p = await LocalNotifications.checkPermissions()
  if (p.display === 'granted') return 'granted'
  if (p.display === 'denied') return 'denied'
  const r = await LocalNotifications.requestPermissions()
  return r.display === 'granted' ? 'granted' : 'denied'
}

/** Cancels every reminder we own and schedules exactly what the settings ask for. */
export async function syncReminders(st: State) {
  if (!notifySupported()) return
  try {
    if ((await LocalNotifications.checkPermissions()).display !== 'granted') return
    const pending = await LocalNotifications.getPending()
    const ours = pending.notifications.filter((n) => n.id >= 8100 && n.id < 8600)
    if (ours.length) await LocalNotifications.cancel({ notifications: ours.map((n) => ({ id: n.id })) })

    const n = st.settings.notify
    const list: LocalNotificationSchema[] = []
    const program: Program | undefined = st.programs[0]
    if (n.workout && program) {
      for (const d of program.days) if (d.weekday != null) {
        list.push({ id: RANGE.workout + d.weekday, title: `היום: יום ${d.name}`, body: d.focus || 'האימון של היום מחכה.', schedule: { on: { weekday: d.weekday + 1, hour: n.hour, minute: 0 }, allowWhileIdle: true } })
      }
    }
    if (n.water) WATER_HOURS.forEach((h, i) => list.push({ id: RANGE.water + i, title: 'מים', body: 'כוס מים עכשיו.', schedule: { on: { hour: h, minute: 0 }, allowWhileIdle: true } }))
    if (n.meals) MEAL_TIMES.forEach(([h, m, label], i) => list.push({ id: RANGE.meals + i, title: label, body: 'מה כתוב בתפריט? אפשר לסמן כשאכלת.', schedule: { on: { hour: h, minute: m }, allowWhileIdle: true } }))
    if (n.weekly) list.push({ id: RANGE.weekly, title: 'סיכום השבוע', body: 'מה עשית השבוע, ומה השתנה. מחכה במסך ההתקדמות.', schedule: { on: { weekday: 7, hour: 20, minute: 0 }, allowWhileIdle: true } })
    if (n.comeback) {
      // four days after the last logged workout, once, at the chosen hour
      const last = st.sessions.filter((s) => Object.values(s.sets).some((l) => l.length)).map((s) => s.date).sort().at(-1)
      if (last) {
        const at = new Date(`${last}T00:00:00`); at.setDate(at.getDate() + 4); at.setHours(n.hour, 0, 0, 0)
        if (at.getTime() > Date.now()) list.push({ id: RANGE.comeback, title: 'הסט הבא מחכה', body: 'כמה ימים בלי אימון. אימון אחד, וחזרת. בלי חשבונות.', schedule: { at, allowWhileIdle: true } })
      }
    }
    if (list.length) await LocalNotifications.schedule({ notifications: list })
  } catch { /* the phone refused; the switches stay as the user set them */ }
}
