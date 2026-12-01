/* End-to-end check of the "איך מבצעים?" guide on the production build (dist/), in Chromium at phone size.
   Run: npm run build && node scripts/check-guide.cjs
   Measures real sizes, load time on a throttled "mid-range phone" profile, frame rate, memory after
   repeated open/close, offline use, a failed download, and a device without 3D. Prints a JSON report. */
const { chromium } = require('playwright')
const http = require('http')
const fs = require('fs')
const path = require('path')

const DIST = path.join(__dirname, '..', 'dist')
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.glb': 'model/gltf-binary', '.woff2': 'font/woff2', '.json': 'application/json', '.webmanifest': 'application/manifest+json' }
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0])
  if (p.endsWith('/')) p += 'index.html'
  const f = path.join(DIST, p)
  if (!f.startsWith(DIST) || !fs.existsSync(f)) { res.statusCode = 404; return res.end() }
  const body = fs.readFileSync(f)
  res.setHeader('content-type', TYPES[path.extname(f)] || 'application/octet-stream')
  res.setHeader('content-length', body.length)
  res.end(body)
})

const report = { checks: {}, numbers: {} }
const ok = (name, pass, detail) => { report.checks[name] = { pass: !!pass, ...(detail !== undefined ? { detail } : {}) } }

async function openWorkout(page, base) {
  await page.goto(base)
  // skip the opening screen if it shows
  await page.waitForSelector('.ex-now, .opening', { timeout: 15000 })
  if (await page.$('.opening')) await page.mouse.click(180, 300)
  await page.waitForSelector('.ex-now', { timeout: 15000 })
}
const guideButton = (page) => page.getByRole('button', { name: 'איך מבצעים?' })
async function openGuide(page) {
  await guideButton(page).click()
  await page.waitForFunction(() => !!(window.__guideViewer || document.querySelector('.g-fallback')), null, { timeout: 60000 })
}
async function closeGuide(page) {
  await page.locator('.guide .viewer-bar .text-btn').click()
  await page.waitForSelector('.guide', { state: 'detached' })
}
const vt = (page) => page.evaluate(() => {
  const s = document.querySelector('.g-time-fill')?.style.transform || ''
  return Number(/scaleX\(([\d.e-]+)\)/.exec(s)?.[1] ?? NaN) * 4.6
})

process.on('unhandledRejection', (e) => { console.log(JSON.stringify(report, null, 1)); console.error(e); process.exit(2) })
server.listen(0, async () => {
  const base = `http://localhost:${server.address().port}/`
  const glbs = fs.readdirSync(path.join(DIST, 'assets')).filter((f) => f.endsWith('.glb'))
  const glb = glbs.find((f) => f.startsWith('bench-press'))
  const viewerJs = fs.readdirSync(path.join(DIST, 'assets')).find((f) => /^viewer-.*\.js$/.test(f))
  const gz = (f) => require('zlib').gzipSync(fs.readFileSync(path.join(DIST, 'assets', f)), { level: 9 }).length
  report.numbers.model_bytes = fs.statSync(path.join(DIST, 'assets', glb)).size
  report.numbers.model_gzip_bytes = gz(glb)
  report.numbers.all_models_bytes = Object.fromEntries(glbs.map((f) => [f, fs.statSync(path.join(DIST, 'assets', f)).size]))
  ok('every model under 300 KB', glbs.length >= 3 && glbs.every((f) => fs.statSync(path.join(DIST, 'assets', f)).size < 300 * 1024), report.numbers.all_models_bytes)
  report.numbers.engine_js_bytes = fs.statSync(path.join(DIST, 'assets', viewerJs)).size
  report.numbers.engine_js_gzip_bytes = gz(viewerJs)

  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--js-flags=--expose-gc', '--enable-precise-memory-info'] })
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, locale: 'he-IL' })
  const page = await ctx.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
  const requests = []
  page.on('request', (r) => requests.push(r.url()))

  await openWorkout(page, base)
  const before = await page.evaluate(() => localStorage.getItem('haset-haba:v1'))
  ok('nothing 3D loads with the workout screen', !requests.some((u) => /viewer-|\.glb|GuideScreen/.test(u)))
  ok('button shown on בנץ פרס', await guideButton(page).isVisible())

  // ---- first open on a mid-range phone profile: 4x slower CPU, "fast 3G"-like network
  const cdp = await ctx.newCDPSession(page)
  await cdp.send('Network.enable')
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 })
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
  const t0 = Date.now()
  await guideButton(page).click()
  // record the bar when it appears (looking again afterwards raced the end of the download)
  const sawProgress = await page.waitForSelector('.g3d-load', { timeout: 5000 }).then(() => true, () => false)
  await page.waitForFunction(() => !!window.__guideViewer, null, { timeout: 90000 })
  report.numbers.first_open_ms_throttled = Date.now() - t0
  ok('loading indicator shown while downloading', sawProgress)
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 })
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 })
  await closeGuide(page)

  // ---- second open: files already here
  let t1 = Date.now()
  await openGuide(page)
  report.numbers.second_open_ms = Date.now() - t1
  await page.waitForTimeout(400)
  await page.screenshot({ path: path.join(__dirname, '..', 'guide-src', 'check-360.png') })

  // ---- controls
  const a = await vt(page); await page.waitForTimeout(1000); const b = await vt(page)
  ok('animation plays', b !== a, { a, b })
  await page.getByRole('button', { name: 'עצירה' }).click()
  const p1 = await vt(page); await page.waitForTimeout(800); const p2 = await vt(page)
  ok('pause stops the motion', Math.abs(p2 - p1) < 1e-6, { p1, p2 })
  await page.getByRole('button', { name: 'הפעלה' }).click()
  const rate = async () => {
    const x = await page.evaluate(() => new Promise((r) => {
      const read = () => Number(/scaleX\(([\d.e-]+)\)/.exec(document.querySelector('.g-time-fill').style.transform)[1]) * 4.6
      const a = read(); const t = performance.now()
      setTimeout(() => r({ d: read() - a, ms: performance.now() - t }), 700)
    }))
    return x.d / (x.ms / 1000)
  }
  await page.getByRole('button', { name: 'מההתחלה' }).click()
  await page.waitForTimeout(100)
  const r1 = await rate()
  await page.getByRole('radio', { name: 'רבע' }).click()
  await page.getByRole('button', { name: 'מההתחלה' }).click()
  await page.waitForTimeout(100)
  const r4 = await rate()
  await page.getByRole('radio', { name: 'חצי' }).click()
  await page.getByRole('button', { name: 'מההתחלה' }).click()
  await page.waitForTimeout(100)
  const r2 = await rate()
  ok('speed changes the animation clock (1 : 0.5 : 0.25)', r4 > 0 && Math.abs(r2 / r1 - 0.5) < 0.12 && Math.abs(r4 / r1 - 0.25) < 0.08, { normal: +r1.toFixed(3), half: +r2.toFixed(3), quarter: +r4.toFixed(3) })
  await page.getByRole('radio', { name: 'רגילה' }).click()
  await page.getByRole('button', { name: 'מההתחלה' }).click()
  const r0 = await vt(page)
  ok('restart goes back to the start', r0 < 0.3, { t: r0 })

  // phases follow the animation; tapping a phase jumps there
  await page.getByRole('button', { name: 'נגיעה' }).click()
  const cue = await page.locator('.g-cue').innerText()
  const tt = await vt(page)
  ok('tapping a phase shows that moment and its words', cue.startsWith('נגיעה') && tt > 2.55 && tt < 2.97, { t: tt, cue })
  await page.getByRole('button', { name: 'הפעלה' }).click()

  // views and touch rotation
  const shot = () => page.locator('.g3d canvas').screenshot()
  await page.getByRole('radio', { name: 'צד' }).click(); await page.waitForTimeout(800)
  const s1 = await shot()
  await page.getByRole('radio', { name: 'מלפנים' }).click(); await page.waitForTimeout(800)
  const s2 = await shot()
  ok('view buttons move the camera', !s1.equals(s2))
  await page.getByRole('button', { name: 'עצירה' }).click()
  const box = await page.locator('.g3d').boundingBox()
  const before3 = await shot()
  const touch = async (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] })
  await touch('touchStart', box.x + box.width * 0.7, box.y + box.height / 2)
  for (let i = 1; i <= 10; i++) await touch('touchMove', box.x + box.width * (0.7 - i * 0.04), box.y + box.height / 2)
  await touch('touchEnd')
  await page.waitForTimeout(600)
  ok('one-finger drag rotates the model', !before3.equals(await shot()))
  await page.getByRole('button', { name: 'הפעלה' }).click()

  // rotating while the animation plays must not cost more per frame than just playing
  // (regression: each drag frame used to book an extra frame, so frames in flight doubled every frame)
  const frameLog = () => page.evaluate(() => { window.__fl = []; const l = (t) => { if (window.__fl) { window.__fl.push(t); requestAnimationFrame(l) } }; requestAnimationFrame(l) })
  const worst = () => page.evaluate(() => { const f = window.__fl; window.__fl = null; return Math.max(...f.slice(1).map((x, i) => x - f[i])) })
  await frameLog(); await page.waitForTimeout(1500); const wPlay = await worst()
  await frameLog()
  await touch('touchStart', box.x + box.width * 0.3, box.y + box.height / 2)
  for (let i = 1; i <= 20; i++) { await touch('touchMove', box.x + box.width * (0.3 + i * 0.02), box.y + box.height / 2); await page.waitForTimeout(16) }
  await touch('touchEnd'); await page.waitForTimeout(800)
  const wDrag = await worst()
  report.numbers.worst_frame_ms = { playing: Math.round(wPlay), rotating_while_playing: Math.round(wDrag) }
  ok('rotating does not stall the frames', wDrag < Math.max(250, wPlay * 3), { playing: Math.round(wPlay), rotating: Math.round(wDrag) })

  // frame rate (software GPU in this test machine: a floor, not a phone number)
  await page.getByRole('radio', { name: 'אלכסון' }).click()
  await page.waitForTimeout(3500)
  report.numbers.stats_software_gpu = await page.evaluate(() => window.__guideViewer.stats())

  // layout at 360: nothing wider than the screen
  const overflow = await page.evaluate(() => document.querySelector('.guide-scroll').scrollWidth - document.querySelector('.guide-scroll').clientWidth)
  ok('no sideways scroll at 360px', overflow <= 0, { overflow })
  await page.locator('.guide-scroll').evaluate((el) => el.scrollTo(0, el.scrollHeight))
  await page.screenshot({ path: path.join(__dirname, '..', 'guide-src', 'check-360-text.png') })
  await closeGuide(page)

  // ---- back on the workout screen: still works, data untouched
  ok('page scroll restored after closing', await page.evaluate(() => document.body.style.overflow === ''))
  ok('saved data unchanged by the guide', (await page.evaluate(() => localStorage.getItem('haset-haba:v1'))) === before)
  await page.getByRole('button', { name: /סיימתי סט/ }).click()
  ok('workout still logs a set after the guide', (await page.evaluate(() => localStorage.getItem('haset-haba:v1'))) !== before)
  // put the test profile back as it was (this browser profile is the test's own)
  await page.evaluate((b) => localStorage.setItem('haset-haba:v1', b), before)
  await openWorkout(page, base)

  // ---- memory: open and close 15 times
  const mem = async () => { for (let i = 0; i < 3; i++) { await cdp.send('HeapProfiler.collectGarbage'); await page.waitForTimeout(150) } return (await cdp.send('Runtime.getHeapUsage')).usedSize }
  for (let i = 0; i < 3; i++) { await openGuide(page); await closeGuide(page) }   // warm-up: code compiled once
  const m0 = await mem()
  const gpu = []
  for (let i = 0; i < 15; i++) {
    await openGuide(page)
    await page.waitForTimeout(250)
    if (i === 0 || i === 14) gpu.push(await page.evaluate(() => window.__guideViewer.stats()))
    await closeGuide(page)
  }
  const m1 = await mem()
  report.numbers.js_heap_before_mb = +(m0 / 1048576).toFixed(1)
  report.numbers.js_heap_after_15_cycles_mb = +(m1 / 1048576).toFixed(1)
  report.numbers.gpu_objects_first_vs_15th = gpu.map((g) => ({ geometries: g.geometries, textures: g.textures, programs: g.programs }))
  ok('no memory growth over 15 open/close cycles (< 3 MB)', m1 - m0 < 3 * 1048576, { growth_mb: +((m1 - m0) / 1048576).toFixed(2) })
  ok('no canvases left after closing', (await page.evaluate(() => document.querySelectorAll('canvas').length)) === 0)

  // ---- offline after first use (service worker caches the engine and the model)
  await page.reload()
  await page.waitForFunction(() => navigator.serviceWorker && navigator.serviceWorker.controller, null, { timeout: 15000 }).catch(() => {})
  await openWorkout(page, base); await openGuide(page); await closeGuide(page)
  await ctx.setOffline(true)
  await page.reload()
  await openWorkout(page, base)
  await openGuide(page)
  ok('guide works offline after the first open', await page.evaluate(() => !!window.__guideViewer))
  await closeGuide(page)
  await ctx.setOffline(false)
  await page.close()

  // ---- failed download: no crash, stills + retry; retry works once the file is back
  // a fresh context without the service worker cache
  const ctx2 = await browser.newContext({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' })
  const p3 = await ctx2.newPage()
  let block = true
  await p3.route('**/*.glb', (r) => (block ? r.abort() : r.continue()))
  await openWorkout(p3, base)
  await openGuide(p3)
  ok('failed download shows the stills and a retry button', await p3.locator('.g-fallback').isVisible() && await p3.getByRole('button', { name: 'לנסות שוב' }).isVisible())
  block = false
  await p3.getByRole('button', { name: 'לנסות שוב' }).click()
  await p3.waitForFunction(() => !!window.__guideViewer, null, { timeout: 30000 }).catch(() => {})
  ok('retry loads the model once it is reachable', await p3.evaluate(() => !!window.__guideViewer))
  await closeGuide(p3)
  ok('workout screen fine after a failed guide', await p3.locator('.ex-now').isVisible())
  await ctx2.close()

  // ---- a device without WebGL
  const b2 = await chromium.launch({ args: ['--disable-webgl', '--disable-3d-apis'] })
  const p4 = await b2.newPage({ viewport: { width: 360, height: 740 } })
  await openWorkout(p4, base)
  await openGuide(p4)
  ok('no 3D on the device: stills and text instead of a black box', await p4.locator('.g-stills img').count() === 3)
  await p4.waitForTimeout(600)
  await p4.screenshot({ path: path.join(__dirname, '..', 'guide-src', 'check-no3d.png') })
  await b2.close()

  // ---- the other guides: found from their exercise in the plan, model loads, phases follow the clip
  const ctx3 = await browser.newContext({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true, locale: 'he-IL' })
  const p5 = await ctx3.newPage()
  p5.on('pageerror', (e) => errors.push(String(e)))
  p5.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
  await openWorkout(p5, base)
  // [day, exercise in the plan, guide title, a phase to tap, the clip time range that phase must land in]
  const others = [
    ['חמישי', 'בנץ אחיזה צרה רוחב הכתפיים', 'בנץ אחיזה צרה', 'דחיפה', [2.9, 3.97]],
    ['שני', 'חזה עליון דאמבלים', 'חזה עליון עם דאמבלים', 'דחיפה', [2.9, 3.97]],
    ['שני', 'משיכה בפולי עליון', 'משיכה בפולי עליון', 'חזרה', [1.9, 3.97]],
    ['חמישי', 'פרפר במכשיר', 'פרפר במכשיר', 'פתיחה', [1.9, 3.97]],
  ]
  for (const [day, exName, title, phaseLabel, [t0, t1]] of others) {
    await p5.getByRole('tab', { name: new RegExp(day) }).click()
    await p5.getByRole('button', { name: new RegExp(`^תרגיל \\d+: ${exName}`) }).click()
    await p5.waitForSelector('.ex-now', { timeout: 5000 })
    const btn = guideButton(p5)
    ok(`button shown on ${exName}`, await btn.isVisible())
    await openGuide(p5)
    const name = await p5.locator('.guide').getAttribute('aria-label')
    ok(`${exName}: its own guide and model load`, name === `איך מבצעים: ${title}` && await p5.evaluate(() => !!window.__guideViewer), { name })
    await p5.getByRole('button', { name: 'עצירה' }).click()
    await p5.getByRole('button', { name: phaseLabel, exact: true }).click()
    const t = await vt(p5)
    ok(`${exName}: tapping a phase moves the clip`, t > t0 && t < t1, { t })
    await closeGuide(p5)
  }
  await ctx3.close()

  ok('no errors in the console', errors.length === 0, errors.slice(0, 5))
  await browser.close()
  server.close()
  const failed = Object.entries(report.checks).filter(([, v]) => !v.pass).map(([k]) => k)
  report.summary = failed.length ? `FAILED: ${failed.join('; ')}` : 'all checks passed'
  console.log(JSON.stringify(report, null, 1))
  process.exit(failed.length ? 1 : 0)
})
