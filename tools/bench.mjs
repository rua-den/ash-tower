// CPU microbenchmark. Stub canvas I/O and decoded images. Run from the repository root.
import { readFileSync } from 'node:fs'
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
const mod = (p) => import(process.cwd() + '/' + p + '.js')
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
const times = []
for (let i = 0; i < 135; i++) {
  const start = performance.now()
  cam.position.set(0.78, 1.9, 3.66)
  cam.rotation.y = 0.28 * Math.sin(i * 0.08)
  pose(hero, 1 / 60, 3.45, {
    time: i / 60,
    attack: 0,
    heavy: false,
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
  renderer.render(scene, cam)
  if (i >= 35) times.push(performance.now() - start)
}
times.sort((a, b) => a - b)
console.log('ms p50 p95', times[50], times[95])
