import { Capacitor } from '@capacitor/core'
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics'
import { LocalNotifications } from '@capacitor/local-notifications'
import { getState } from './store'

const vibrate = () => getState().settings?.vibration !== false

const native = Capacitor.isNativePlatform()

export function tap() {
  if (!vibrate()) return
  if (native) Haptics.impact({ style: ImpactStyle.Light }).catch(() => {})
  else navigator.vibrate?.(8)
}

export function done() {
  if (!vibrate()) return
  if (native) Haptics.notification({ type: NotificationType.Success }).catch(() => {})
  else navigator.vibrate?.([60, 80, 60])
}

let ctx: AudioContext | null = null
export function beep() {
  try {
    ctx ??= new AudioContext()
    const t = ctx.currentTime
    for (const [i, f] of [880, 1175].entries()) {
      const o = ctx.createOscillator()
      const g = ctx.createGain()
      o.frequency.value = f
      g.gain.setValueAtTime(0.0001, t + i * 0.18)
      g.gain.exponentialRampToValueAtTime(0.25, t + i * 0.18 + 0.02)
      g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.18 + 0.16)
      o.connect(g).connect(ctx.destination)
      o.start(t + i * 0.18)
      o.stop(t + i * 0.18 + 0.18)
    }
  } catch { /* no audio */ }
}

const REST_ID = 7001

/** Asked once, right after the opening screen, so the system prompt never interrupts a set. */
export async function askNotifyOnce() {
  if (!native) return
  try {
    if (localStorage.getItem('haset-haba:notify-asked')) return
    localStorage.setItem('haset-haba:notify-asked', '1')
    const p = await LocalNotifications.checkPermissions()
    if (p.display === 'prompt' || p.display === 'prompt-with-rationale') await LocalNotifications.requestPermissions()
  } catch { /* not available */ }
}

/** So the rest still ends with a buzz when the screen is locked. */
export async function scheduleRestEnd(at: number, next: string) {
  if (!native) return
  try {
    // never prompt mid-workout: permission is asked once when the app opens (askNotifyOnce)
    if ((await LocalNotifications.checkPermissions()).display !== 'granted') return
    await LocalNotifications.cancel({ notifications: [{ id: REST_ID }] })
    await LocalNotifications.schedule({
      notifications: [{
        id: REST_ID,
        title: 'נגמרה המנוחה',
        body: next,
        schedule: { at: new Date(at), allowWhileIdle: true },
      }],
    })
  } catch { /* permission refused: the in-app timer still works */ }
}

export function cancelRestEnd() {
  if (native) LocalNotifications.cancel({ notifications: [{ id: REST_ID }] }).catch(() => {})
}
