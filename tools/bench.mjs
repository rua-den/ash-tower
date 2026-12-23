// CPU microbenchmark. Stub canvas I/O and decoded images. Run from the repository root.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
let seed = 27
Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
globalThis.self = globalThis
globalThis.Image = class {
  addEventListener() {}
}
globalThis.ImageBitmap = class {
  width = 1672
  height = 941
}
globalThis.createImageBitmap = async () => new ImageBitmap()
const ctx = new Proxy(
  {
    getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
  },
  { get: (o, k) => o[k] ?? (() => ctx) },
)
const canvas = () => ({
  style: {},
  getContext: () => ctx,
  addEventListener() {},
})
globalThis.document = { createElement: canvas, createElementNS: canvas }
// A bare Windows path is not a valid import specifier, so pass a file URL.
const mod = (p) => import(pathToFileURL(resolve(p + '.js')).href)
const T = await mod('vendor/three/three'),
  { actor } = await mod('src/actors/rig'),
  { buildRoof } = await mod('src/world/roof'),
  { software } = await mod('src/render/software'),
  { GLTFLoader } = await mod('vendor/three/GLTFLoader'),
  { pose } = await mod('src/actors/motion')
const model = await new GLTFLoader().parseAsync(
  Uint8Array.from(readFileSync('assets/models/survivor.glb')).buffer,
  '',
)
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(64, 16 / 9, 0.04, 200),
  renderer = software(canvas())
renderer.setSize(1280, 720)
buildRoof(scene)
for (const o of scene.children) o.userData.fixed = true
const hero = actor(scene, 0, 0, 0, model),
  mobs = [1, 2, 3, 4].map((i) => actor(scene, i, (i - 2.5) * 1.75, -i))
const crowd = process.argv.includes('--crowd')
const first = process.argv.includes('--first')
const { hands } = await mod('src/render/hands')
const { effects } = await mod('src/vfx/effects')
const { follow } = await mod('src/render/camera')
const overlay = first ? hands(hero) : null,
  sky = scene.children[0]
const fx = crowd ? effects(scene, hero, true) : null
if (crowd)
  mobs.forEach((m, i) => {
    const angle = (i * Math.PI) / 2 + 0.35
    m.p.set(1.16 * Math.sin(angle), 0, 1.16 * Math.cos(angle))
    m.root.rotation.y = angle
  })
const times = []
for (let i = 0; i < 135; i++) {
  const start = performance.now()
  const attack = crowd ? Math.max(0, 0.78 - (i % 60) / 60) : 0
  if (crowd)
    follow(cam, sky, scene, hero, i * 0.039, -0.14, 0, 1 / 60, [], {
      first,
      shake: 0,
    })
  else {
    cam.position.set(0.78, 1.9, 3.66)
    cam.rotation.y = 0.28 * Math.sin(i * 0.08)
  }
  pose(hero, 1 / 60, crowd ? 0 : 3.45, {
    time: i / 60,
    attack,
    heavy: crowd,
    combo: 1,
    dodge: 0,
  })
  for (let m of mobs)
    pose(m, 1 / 60, 1.2, {
      time: i / 60,
      attack: 0,
      heavy: false,
      combo: 1,
      dodge: 0,
    })
  if (crowd) {
    for (const m of mobs) {
      m.wind = ((i + m.z * 8) % 36) / 72
      fx.warn(m)
      if (i % 30 === 10) fx.burst(m.p, 'hit')
    }
    fx.update(1 / 60, first ? 0 : attack, true, 1, 0)
  }
  overlay?.update(cam.aspect, i / 60, attack, 1, true, 0, 0)
  renderer.render(scene, cam, overlay)
  if (i >= 35) times.push(performance.now() - start)
}
times.sort((a, b) => a - b)
console.log('ms p50 p95', times[50], times[95])
