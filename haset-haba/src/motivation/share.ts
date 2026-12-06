/* Turns a message into a 1080×1350 image in the app's look (graded photo, black, Karantina)
   and hands it to the share sheet. Drawn on a canvas, so it works offline. */
import type { Msg } from './library'
import { PHOTOS } from '../photos'
import { deliver } from '../backup'

const W = 1080, H = 1350

const BACKDROPS = [PHOTOS.open, PHOTOS.progress, PHOTOS.journey, PHOTOS.goals]

const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src })

/** Greedy word wrap that measures with the real font. */
function wrap(ctx: CanvasRenderingContext2D, text: string, max: number) {
  const lines: string[] = []
  let line = ''
  for (const word of text.split(/\s+/)) {
    const test = line ? `${line} ${word}` : word
    if (ctx.measureText(test).width > max && line) { lines.push(line); line = word } else line = test
  }
  if (line) lines.push(line)
  return lines
}

export async function renderMessage(m: Msg): Promise<Blob> {
  await Promise.all([document.fonts.load('700 120px Karantina'), document.fonts.load('500 40px "Heebo Variable"')]).catch(() => {})
  const c = document.createElement('canvas')
  c.width = W; c.height = H
  const ctx = c.getContext('2d')!
  ctx.fillStyle = '#0b0b0a'
  ctx.fillRect(0, 0, W, H)

  // photo, cover-cropped into the top two thirds
  const photo = BACKDROPS[[...m.id].reduce((a, ch) => a + ch.charCodeAt(0), 0) % BACKDROPS.length]
  try {
    const img = await loadImage(photo.src)
    const boxH = H * 0.62
    const scale = Math.max(W / img.width, boxH / img.height)
    const w = img.width * scale, h = img.height * scale
    ctx.save()
    ctx.beginPath(); ctx.rect(0, 0, W, boxH); ctx.clip()
    ctx.globalAlpha = 0.85
    ctx.drawImage(img, (W - w) / 2, (boxH - h) / 2, w, h)
    ctx.restore()
    const g = ctx.createLinearGradient(0, boxH * 0.45, 0, boxH)
    g.addColorStop(0, 'rgba(11,11,10,0)')
    g.addColorStop(1, 'rgba(11,11,10,1)')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, W, boxH)
  } catch { /* no photo: plain black works too */ }

  const pad = 84
  ctx.direction = 'rtl'
  ctx.textAlign = 'right'
  ctx.textBaseline = 'alphabetic'

  // the message, as large as it can be while fitting
  let size = 132
  let lines: string[] = []
  for (; size >= 64; size -= 6) {
    ctx.font = `700 ${size}px Karantina, "Heebo Variable", sans-serif`
    lines = wrap(ctx, m.he, W - pad * 2)
    if (lines.length * size * 0.98 <= H * 0.5) break
  }
  ctx.fillStyle = '#f3efe6'
  const lineH = size * 0.98
  let y = H - pad - 150 - (lines.length - 1) * lineH
  for (const l of lines) { ctx.fillText(l, W - pad, y); y += lineH }

  // attribution and brand
  ctx.fillStyle = '#2b4bff'
  ctx.fillRect(pad, H - pad - 96, W - pad * 2, 4)
  ctx.font = '500 34px "Heebo Variable", sans-serif'
  ctx.fillStyle = 'rgba(243,239,230,0.72)'
  if (m.author) ctx.fillText(m.author, W - pad, H - pad - 40)
  ctx.textAlign = 'left'
  ctx.direction = 'rtl'
  ctx.font = '700 48px Karantina, sans-serif'
  ctx.fillStyle = '#f3efe6'
  ctx.fillText('הסט הבא', pad, H - pad - 34)

  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('canvas'))), 'image/png'))
}

export async function shareMessage(m: Msg) {
  const blob = await renderMessage(m)
  return deliver(`haset-haba-${m.id}.png`, blob, 'משפט מהסט הבא')
}
