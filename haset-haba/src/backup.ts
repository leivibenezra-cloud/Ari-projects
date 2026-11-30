/* Backup, restore and export. Everything stays on the phone unless the user shares the file.
   Backup file: one JSON with the app state and the nutrition photos (as data URLs). */
import * as XLSX from 'xlsx'
import { Capacitor } from '@capacitor/core'
import { Directory, Filesystem } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'
import { getState, migrate, replaceAll, exInfo, KEY, type State } from './store'
import { getImage, putImage } from './images'
import { todayKey, WEEKDAYS } from './model'

const APP = 'haset-haba'

type BackupFile = { app: typeof APP; format: 1; exportedAt: string; state: State; images: Record<string, string> }

const blobToDataUrl = (b: Blob) =>
  new Promise<string>((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result as string); r.onerror = () => rej(r.error); r.readAsDataURL(b) })

const dataUrlToBlob = async (u: string) => (await fetch(u)).blob()

/** Hands a file to the user: Android share sheet (WhatsApp, Drive, Files), or a download on the web. */
export async function deliver(name: string, blob: Blob, title: string): Promise<'shared' | 'downloaded'> {
  if (Capacitor.isNativePlatform()) {
    const data = (await blobToDataUrl(blob)).split(',')[1]
    const { uri } = await Filesystem.writeFile({ path: name, data, directory: Directory.Cache })
    await Share.share({ title, files: [uri], dialogTitle: title })
    return 'shared'
  }
  // iPhone (Safari / home-screen app): the share sheet can save to Files or send to WhatsApp
  const file = new File([blob], name, { type: blob.type || 'application/octet-stream' })
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title }); return 'shared' }
    catch (e) { if ((e as Error)?.name === 'AbortError') throw e }
  }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  document.body.appendChild(a)
  a.click()
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove() }, 1000)
  return 'downloaded'
}

export async function backup() {
  const state = getState()
  const images: Record<string, string> = {}
  for (const f of state.food) {
    const b = await getImage(f.id).catch(() => undefined)
    if (b) images[f.id] = await blobToDataUrl(b)
  }
  for (const day of Object.values(state.meals ?? {})) {
    for (const m of day) if (m.photo) {
      const b = await getImage(m.photo).catch(() => undefined)
      if (b) images[m.photo] = await blobToDataUrl(b)
    }
  }
  const file: BackupFile = { app: APP, format: 1, exportedAt: new Date().toISOString(), state, images }
  const blob = new Blob([JSON.stringify(file)], { type: 'application/json' })
  return deliver(`haset-haba-backup-${todayKey()}.json`, blob, 'גיבוי של הסט הבא')
}

export type RestoreCheck = { ok: true; file: BackupFile; summary: string } | { ok: false; error: string }

/** Reads and validates a backup file without changing anything. */
export async function readBackup(f: File): Promise<RestoreCheck> {
  let parsed: BackupFile
  try { parsed = JSON.parse(await f.text()) } catch { return { ok: false, error: 'זה לא קובץ גיבוי. צריך את קובץ ה־json שהאפליקציה יצרה.' } }
  if (parsed?.app !== APP || !parsed.state || !Array.isArray(parsed.state.programs) || !Array.isArray(parsed.state.sessions)) {
    return { ok: false, error: 'הקובץ נפתח, אבל הוא לא גיבוי של הסט הבא.' }
  }
  const sets = parsed.state.sessions.reduce((a, s) => a + Object.values(s.sets ?? {}).reduce((b, l) => b + l.length, 0), 0)
  const days = new Set(parsed.state.sessions.map((s) => s.date)).size
  const when = new Date(parsed.exportedAt).toLocaleDateString('he-IL')
  return { ok: true, file: parsed, summary: `גיבוי מ־${when}: ${parsed.state.programs.length} תוכניות, ${days} ימי אימון, ${sets} סטים, ${Object.keys(parsed.images ?? {}).length} תמונות.` }
}

/** Replaces the data on this phone with the backup. The current data is kept aside first. */
export async function restore(file: BackupFile) {
  try { localStorage.setItem(`${KEY}:before-restore`, JSON.stringify(getState())) } catch { /* no space: the backup itself is the safety net */ }
  for (const [id, url] of Object.entries(file.images ?? {})) await putImage(id, await dataUrlToBlob(url))
  replaceAll(migrate({ ...file.state, demo: false } as State & Record<string, unknown>))
}

/** Every logged set as a spreadsheet row. */
export async function exportHistory() {
  const s = getState()
  const rows: (string | number)[][] = [['תאריך', 'יום', 'תוכנית', 'תרגיל', 'סט', 'משקל (ק״ג)', 'חזרות', 'שעה']]
  const sessions = [...s.sessions].sort((a, b) => (a.date < b.date ? -1 : 1))
  for (const sess of sessions) {
    const prog = s.programs.find((p) => p.id === sess.programId)
    const day = prog?.days.find((d) => d.id === sess.dayId)
    for (const [exId, list] of Object.entries(sess.sets)) {
      const info = exInfo(s, sess, exId)
      list.forEach((l, i) => rows.push([
        sess.date, day ? `יום ${day.name}` : WEEKDAYS[new Date(sess.date).getDay()], prog?.title ?? '', info?.name ?? '',
        i + 1, l.w ?? '', l.r, new Date(l.t).toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit' }),
      ]))
    }
  }
  const ws = XLSX.utils.aoa_to_sheet(rows)
  ws['!cols'] = [{ wch: 11 }, { wch: 9 }, { wch: 18 }, { wch: 32 }, { wch: 5 }, { wch: 10 }, { wch: 7 }, { wch: 7 }]
  const wb = XLSX.utils.book_new()
  wb.Workbook = { Views: [{ RTL: true }] }
  XLSX.utils.book_append_sheet(wb, ws, 'היסטוריה')
  const out = XLSX.write(wb, { type: 'array', bookType: 'xlsx' })
  const blob = new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
  return { rows: rows.length - 1, result: await deliver(`haset-haba-history-${todayKey()}.xlsx`, blob, 'היסטוריית אימונים') }
}
