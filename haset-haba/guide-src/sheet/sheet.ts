/* Dev-only page for guide-src/shoot.cjs: one viewer, driven from the test (seek, view). Not part of the app build. */
import { createViewer } from '../../src/guide/viewer'

const q = new URLSearchParams(location.search)
const views = JSON.parse(q.get('views')!)
createViewer(document.getElementById('v')!, { url: q.get('url')!, views, initialView: 'angle', reducedMotion: true })
  .then((v) => { v.pause(); (window as unknown as { __v: typeof v }).__v = v })
