/* The 3D exercise viewer. Plain three.js, loaded only when a guide opens (dynamic import).
   One scene per open guide; everything it creates is released in dispose(), including the GL context.
   The model file is fetched once per app run (shared promise) and kept by the service worker for offline. */
import {
  ACESFilmicToneMapping, AnimationClip, AnimationMixer, CanvasTexture, Clock, Color, DirectionalLight, HemisphereLight,
  LoopRepeat, Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D, PerspectiveCamera, PlaneGeometry, PMREMGenerator,
  SRGBColorSpace, Scene, Vector3, WebGLRenderer, type AnimationAction, type Material, type Texture,
} from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'

export type View = 'front' | 'side' | 'angle'
export type ViewerStats = { fps: number; frameMs: number; worstMs: number; pixelRatio: number; geometries: number; textures: number; programs: number; triangles: number; gpu: string }

export type Viewer = {
  duration: number
  play(): void
  pause(): void
  restart(): void
  setSpeed(s: number): void
  seek(t: number): void
  setView(v: View): void
  setMuscles(on: boolean): void
  stats(): ViewerStats
  dispose(): void
}

export type ViewerOptions = {
  url: string
  /** camera framing per view: where the camera sits and what it looks at (metres, Y up) */
  views: Record<View, { pos: [number, number, number]; target: [number, number, number] }>
  initialView: View
  onProgress?: (loaded: number, total: number) => void
  onFrame?: (t: number) => void
  onContextLost?: () => void
  reducedMotion?: boolean
}

/* ---------- loading: one request per file per app run ---------- */
const files = new Map<string, Promise<ArrayBuffer>>()
const listeners = new Map<string, Set<(l: number, t: number) => void>>()

function fetchModel(url: string, onProgress?: (l: number, t: number) => void): Promise<ArrayBuffer> {
  if (onProgress) {
    if (!listeners.has(url)) listeners.set(url, new Set())
    listeners.get(url)!.add(onProgress)
  }
  let p = files.get(url)
  if (!p) {
    p = (async () => {
      const res = await fetch(url)
      if (!res.ok) throw new Error(`model ${res.status}`)
      const total = Number(res.headers.get('content-length')) || 0
      if (!res.body) return res.arrayBuffer()
      const reader = res.body.getReader()
      const parts: Uint8Array[] = []
      let loaded = 0
      for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        parts.push(value)
        loaded += value.length
        listeners.get(url)?.forEach((f) => f(loaded, total))
      }
      const out = new Uint8Array(loaded)
      let o = 0
      for (const part of parts) { out.set(part, o); o += part.length }
      return out.buffer
    })()
    files.set(url, p)
    // a failed download must not stick: the next open tries again
    p.catch(() => files.delete(url))
  }
  const done = () => { if (onProgress) listeners.get(url)?.delete(onProgress) }
  p.then(done, done)
  return p
}

/** Starts the download without building anything (used to warm the next exercise). */
export const prefetch = (url: string) => { fetchModel(url).catch(() => {}) }

export function webglAvailable(): boolean {
  try {
    const c = document.createElement('canvas')
    const gl = (c.getContext('webgl2') || c.getContext('webgl')) as WebGLRenderingContext | null
    if (!gl) return false
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    return true
  } catch { return false }
}

/* ---------- look: the app's own palette, studio light on black ---------- */
const BODY = new Color('#8f8a80')
const COBALT = new Color('#2b4bff')

function contactShadow(): Mesh {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')!
  const grd = g.createRadialGradient(64, 64, 4, 64, 64, 64)
  grd.addColorStop(0, 'rgba(0,0,0,0.75)')
  grd.addColorStop(0.55, 'rgba(0,0,0,0.35)')
  grd.addColorStop(1, 'rgba(0,0,0,0)')
  g.fillStyle = grd
  g.fillRect(0, 0, 128, 128)
  const tex = new CanvasTexture(c)
  tex.colorSpace = SRGBColorSpace
  const m = new Mesh(new PlaneGeometry(2.6, 2.2), new MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }))
  m.rotation.x = -Math.PI / 2
  m.position.y = 0.002
  m.renderOrder = -1
  return m
}

/** Body shading from the vertex colours baked in Blender: R = working muscles (1 main, .55 helping),
 *  G = clothing (1) or skin (0), B = which cloth (0 shirt, .5 shorts, 1 shoes). */
function bodyMaterial(base: MeshStandardMaterial) {
  const uniforms = {
    uMuscle: { value: 0 }, uTint: { value: COBALT },
    uShirt: { value: new Color('#3a3934') }, uShorts: { value: new Color('#1b1b1a') }, uShoes: { value: new Color('#262523') },
  }
  base.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 color;\nvarying vec3 vBody;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBody = color.rgb;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uMuscle;\nuniform vec3 uTint, uShirt, uShorts, uShoes;\nvarying vec3 vBody;')
      .replace('#include <color_fragment>', [
        '#include <color_fragment>',
        'vec3 cloth = vBody.b < 0.5 ? mix(uShirt, uShorts, vBody.b * 2.0) : mix(uShorts, uShoes, vBody.b * 2.0 - 1.0);',
        'diffuseColor.rgb = mix(diffuseColor.rgb, cloth, smoothstep(0.35, 0.65, vBody.g));',
        'float m = vBody.r;',
        'diffuseColor.rgb = mix(diffuseColor.rgb, uTint * (0.6 + 0.4 * m), smoothstep(0.1, 0.6, m) * uMuscle * 0.75);',
      ].join('\n'))
  }
  return uniforms
}

export async function createViewer(host: HTMLElement, opts: ViewerOptions): Promise<Viewer> {
  const buffer = await fetchModel(opts.url, opts.onProgress)

  const canvas = document.createElement('canvas')
  canvas.className = 'g3d-canvas'
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'default' })
  renderer.outputColorSpace = SRGBColorSpace
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05
  // phones: 1.5x is sharp enough on a small canvas and saves ~45% of the pixels of 2x (3x screens send 3)
  const touch = window.matchMedia?.('(pointer: coarse)').matches
  let pixelRatio = Math.min(window.devicePixelRatio || 1, touch ? 1.5 : 2)
  renderer.setPixelRatio(pixelRatio)
  const gpu = (() => {
    try {
      const gl = renderer.getContext()
      const ext = gl.getExtension('WEBGL_debug_renderer_info')
      return String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER))
    } catch { return '?' }
  })()

  const scene = new Scene()
  const pmrem = new PMREMGenerator(renderer)
  const room = new RoomEnvironment()
  const envTex: Texture = pmrem.fromScene(room, 0.04).texture
  room.traverse((o) => { if ((o as Mesh).isMesh) { (o as Mesh).geometry.dispose(); ((o as Mesh).material as Material).dispose() } })
  scene.environment = envTex
  scene.environmentIntensity = 0.35

  scene.add(new HemisphereLight('#f3efe6', '#0b0b0a', 0.9))
  const key = new DirectionalLight('#fff6e8', 2.2)
  key.position.set(1.6, 3.2, 1.2)
  scene.add(key)
  const rim = new DirectionalLight('#c9d2ff', 1.4)
  rim.position.set(-2, 1.6, -2.4)
  scene.add(rim)
  scene.add(contactShadow())

  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const gltf = await loader.parseAsync(buffer.slice(0), '')
  const root = gltf.scene
  scene.add(root)

  let muscle: { uMuscle: { value: number } } | null = null
  root.traverse((o) => {
    const m = o as Mesh
    if (!m.isMesh) return
    m.frustumCulled = false // skinned: the bind-pose box is wrong once the body lies on the bench
    const mat = m.material as MeshStandardMaterial
    if (/^(Athlete|body)/i.test(m.name) || (m as { isSkinnedMesh?: boolean }).isSkinnedMesh) {
      const isEye = /eye/i.test(mat.name)
      const nm = new MeshStandardMaterial({ color: isEye ? '#1a1918' : BODY, roughness: isEye ? 0.3 : 0.62, metalness: 0 })
      if (!isEye && m.geometry.getAttribute('color')) muscle = bodyMaterial(nm)
      mat.dispose()
      m.material = nm
    }
  })

  const camera = new PerspectiveCamera(32, 1, 0.05, 30)
  const controls = new OrbitControls(camera, canvas)
  controls.enablePan = false
  controls.enableDamping = true
  controls.dampingFactor = 0.12
  controls.rotateSpeed = 0.8
  controls.minDistance = 1.4
  controls.maxDistance = 5
  controls.minPolarAngle = 0.15
  controls.maxPolarAngle = Math.PI / 2 - 0.02 // never under the floor

  const mixer = new AnimationMixer(root)
  // Blender writes the body and the bar as separate clips; they share one timeline
  const clip = gltf.animations.length ? new AnimationClip('rep', -1, gltf.animations.flatMap((a) => a.tracks)) : null
  let action: AnimationAction | null = null
  if (clip) {
    action = mixer.clipAction(clip)
    action.setLoop(LoopRepeat, Infinity)
    action.play()
  }
  const duration = clip?.duration ?? 0

  let playing = true
  let needsRender = true
  let raf = 0
  let disposed = false

  host.appendChild(canvas)
  const resize = () => {
    const w = host.clientWidth || 1
    const h = host.clientHeight || 1
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    // a portrait phone sees less across: step back so the athlete and the bar stay in frame
    camera.zoom = Math.min(1, (w / h) / 1.3)
    camera.updateProjectionMatrix()
    needsRender = true
  }
  const ro = new ResizeObserver(resize)
  ro.observe(host)

  // camera moves between preset views
  let tween: { from: Vector3; to: Vector3; tFrom: Vector3; tTo: Vector3; start: number; ms: number } | null = null
  const setView = (v: View, instant = false) => {
    const { pos, target } = opts.views[v]
    const to = new Vector3(...pos)
    const tTo = new Vector3(...target)
    if (instant || opts.reducedMotion) {
      camera.position.copy(to); controls.target.copy(tTo); controls.update(); tween = null
    } else {
      tween = { from: camera.position.clone(), to, tFrom: controls.target.clone(), tTo, start: performance.now(), ms: 650 }
    }
    needsRender = true
    wake()
  }
  const clock = new Clock()
  const openedAt = performance.now()
  // frame timing for the stats and the automatic quality step-down
  let frames = 0, acc = 0, fps = 0, frameMs = 0, slowWindows = 0, worst = 0, worstMs = 0
  controls.addEventListener('change', () => { needsRender = true; wake() })
  // while a finger is on the model nothing heavy may happen (no resolution change mid-drag)
  let touching = false
  controls.addEventListener('start', () => { touching = true })
  controls.addEventListener('end', () => { touching = false; frames = 0; acc = 0; worst = 0; slowWindows = 0 })

  const tick = () => {
    raf = 0
    if (disposed) return
    const dt = Math.min(clock.getDelta(), 0.1)
    let active = false
    if (tween) {
      const k = Math.min(1, (performance.now() - tween.start) / tween.ms)
      const e = 1 - Math.pow(1 - k, 3)
      camera.position.lerpVectors(tween.from, tween.to, e)
      controls.target.lerpVectors(tween.tFrom, tween.tTo, e)
      if (k >= 1) tween = null
      active = true
    }
    if (controls.update()) active = true
    if (playing && action) {
      mixer.update(dt)
      opts.onFrame?.(action.time)
      active = true
    }
    if (active || needsRender) {
      renderer.render(scene, camera)
      needsRender = false
      frames++
      acc += dt
      worst = Math.max(worst, dt)
      if (acc >= 1) {
        fps = frames / acc
        frameMs = (acc / frames) * 1000
        worstMs = worst * 1000
        frames = 0; acc = 0; worst = 0
        // mid-range phones: lower the resolution a step if we can't hold ~40 fps for two seconds,
        // only while just watching (never during a drag or a camera move)
        // and only in the first seconds after opening: later a resolution change would be a visible hitch
        if (playing && !touching && !tween && fps < 40 && pixelRatio > 1 && performance.now() - openedAt < 6000) {
          if (++slowWindows >= 2) {
            pixelRatio = Math.max(1, pixelRatio - 0.5)
            renderer.setPixelRatio(pixelRatio)
            resize()
            slowWindows = 0
          }
        } else slowWindows = 0
      }
    }
    // keep the loop alive only while something moves; a paused guide costs nothing.
    // `controls.update()` above fires 'change', whose handler may already have booked the next frame:
    // book it only once, or every drag frame doubles the number of frames in flight.
    if ((active || tween) && !raf) raf = requestAnimationFrame(tick)
  }
  const wake = () => {
    if (!raf && !disposed && !document.hidden) { clock.getDelta(); raf = requestAnimationFrame(tick) }
  }
  const onVis = () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0 } else wake() }
  document.addEventListener('visibilitychange', onVis)

  const onLost = (e: Event) => { e.preventDefault(); cancelAnimationFrame(raf); raf = 0; opts.onContextLost?.() }
  canvas.addEventListener('webglcontextlost', onLost)

  setView(opts.initialView, true)
  resize()
  wake()

  return {
    duration,
    play() { playing = true; wake() },
    pause() { playing = false; needsRender = true; wake() },
    restart() { if (action) { action.time = 0; mixer.update(0); opts.onFrame?.(0) } playing = true; needsRender = true; wake() },
    setSpeed(s) { mixer.timeScale = s },
    seek(t) { if (action) { action.time = Math.max(0, Math.min(duration - 1e-3, t)); mixer.update(0); opts.onFrame?.(action.time) } needsRender = true; wake() },
    setView: (v) => setView(v),
    setMuscles(on) { if (muscle) { muscle.uMuscle.value = on ? 1 : 0; needsRender = true; wake() } },
    stats() {
      const i = renderer.info
      return { fps: Math.round(fps), frameMs: Math.round(frameMs * 10) / 10, worstMs: Math.round(worstMs), pixelRatio, gpu, geometries: i.memory.geometries, textures: i.memory.textures, programs: i.programs?.length ?? 0, triangles: i.render.triangles }
    },
    dispose() {
      if (disposed) return
      disposed = true
      cancelAnimationFrame(raf)
      document.removeEventListener('visibilitychange', onVis)
      canvas.removeEventListener('webglcontextlost', onLost)
      ro.disconnect()
      controls.dispose()
      mixer.stopAllAction()
      if (clip) mixer.uncacheClip(clip)
      mixer.uncacheRoot(root)
      scene.traverse((o: Object3D) => {
        const m = o as Mesh
        if (m.geometry) m.geometry.dispose()
        const mats = m.material ? (Array.isArray(m.material) ? m.material : [m.material]) : []
        for (const mat of mats) {
          for (const v of Object.values(mat)) if (v && (v as Texture).isTexture) (v as Texture).dispose()
          mat.dispose()
        }
      })
      envTex.dispose()
      pmrem.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
      canvas.remove()
    },
  }
}
