/* Pictures of a built guide model, through the app's own viewer (vite dev server + Chromium).
   node guide-src/shoot.cjs <id> <sheet.png> [stills]
     <id>: a guide id in src/guide/catalog.ts (its model url, views, duration and phases are read from there)
     sheet: one 8-frame contact sheet (4 moments x side/front) to check the technique by eye
     stills: also writes src/guide/assets/<model>-1..3.webp (start, far end, way back) for phones without 3D */
const { chromium } = require('playwright')
const path = require('path')
const fs = require('fs')
const ROOT = path.join(__dirname, '..')

;(async () => {
  const [id, sheetPath, stills] = process.argv.slice(2)
  const vite = await import('vite')
  const server = await vite.createServer({ root: ROOT, logLevel: 'error', server: { port: 5199 } })
  await server.listen()
  const base = 'http://localhost:5199'
  // read the guide entry through vite (it resolves the asset imports)
  const mod = await server.ssrLoadModule('/src/guide/catalog.ts')
  const g = mod.GUIDES[id]
  if (!g) throw new Error('no guide ' + id)
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  const page = await browser.newPage({ viewport: { width: 800, height: 600 }, deviceScaleFactor: 1 })
  page.on('pageerror', (e) => console.error(String(e)))
  await page.goto(`${base}/guide-src/sheet/index.html?url=${encodeURIComponent(g.model.url)}&views=${encodeURIComponent(JSON.stringify(g.model.views))}`)
  await page.waitForFunction(() => !!window.__v, null, { timeout: 60000 })
  if (process.env.MUSCLES) await page.evaluate(() => window.__v.setMuscles(true))   // MUSCLES=1: sheet with the working muscles lit
  const shot = async (t, view) => {
    await page.evaluate(([t, view]) => { window.__v.setView(view); window.__v.seek(t) }, [t, view])
    await page.waitForTimeout(900)   // the camera eases to the view
    return page.locator('#v').screenshot()
  }
  // every guide has five phases: hold, move, the far end, move back, hold (ids differ per exercise)
  const [, go, far, back] = g.phases
  const mid = (p) => (p.from + p.to) / 2
  const at = (id) => (id === g.phases[0].id ? 0 : id === far.id ? far.from + 0.15 : mid(g.phases.find((p) => p.id === id)))
  const moments = [0, mid(go), at(far.id), mid(back)]
  const frames = []
  for (const view of ['side', 'front']) for (const t of moments) frames.push({ t, view, png: (await shot(t, view)).toString('base64') })
  const sheet = await browser.newPage({ viewport: { width: 1600, height: 600 } })
  await sheet.setContent(`<body style="margin:0;background:#000;display:grid;grid-template-columns:repeat(4,400px)">${frames.map((f) =>
    `<div style="position:relative"><img style="width:400px;display:block" src="data:image/png;base64,${f.png}"><span style="position:absolute;left:6px;top:4px;color:#fff;font:14px sans-serif">${f.view} ${f.t.toFixed(2)}s</span></div>`).join('')}</body>`)
  await sheet.screenshot({ path: sheetPath, fullPage: true })
  if (stills) {
    const name = path.basename(g.model.url).replace(/\.glb.*$/, '')   // dev server: no hash in the name
    for (const [i, p] of g.model.stills.entries()) {
      const t = at(p.phase)
      const png = (await shot(t, 'angle')).toString('base64')
      const webp = await sheet.evaluate(async (b64) => {
        const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode()
        const c = document.createElement('canvas'); c.width = 800; c.height = 600
        c.getContext('2d').drawImage(img, 0, 0)
        return c.toDataURL('image/webp', 0.8).split(',')[1]
      }, png)
      const out = path.join(ROOT, 'src/guide/assets', `${name}-${i + 1}.webp`)
      fs.writeFileSync(out, Buffer.from(webp, 'base64'))
      console.log('still', out, Buffer.from(webp, 'base64').length)
    }
  }
  await browser.close()
  await server.close()
  console.log('sheet', sheetPath)
})().catch((e) => { console.error(e); process.exit(1) })
