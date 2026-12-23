import { bladeEmbers } from '../../vendor/eteru/embers.js'
import * as T from '../../vendor/three/three.js'
import { mesh, lit } from '../core/geometry.js'
// Sample the actual weapon sockets in world space, so trails stay behind the hand during movement.
export function response(scene, hero) {
  const n = 20,
    geo = new T.BufferGeometry(),
    pos = new T.BufferAttribute(new Float32Array(n * 6), 3)
  geo.setAttribute('position', pos)
  const idx = []
  for (let i = 2; i < n * 2; i += 2) idx.push(i - 2, i - 1, i, i, i - 1, i + 1)
  geo.setIndex(idx)
  const mat = new T.MeshBasicMaterial({
    color: 0xffb537,
    side: T.DoubleSide,
    transparent: true,
    opacity: 0.31,
    blending: T.AdditiveBlending,
    depthWrite: false,
  })
  const trace = mesh(scene, geo, mat, 0, 0, 0)
  trace.visible = false
  trace.frustumCulled = false
  const edgeGeo = geo.clone()
  const edgePos = edgeGeo.attributes.position
  const edge = mesh(
    scene,
    edgeGeo,
    new T.MeshBasicMaterial({
      color: 0xffedbb,
      side: T.DoubleSide,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
    0,
    0,
    0,
  )
  edge.frustumCulled = false
  edge.visible = false
  const ring = new T.RingGeometry(0.955, 1, 32),
    blue = lit(0x95f5ff),
    amber = lit(0xffb363),
    danger = lit(0xff4424)
  const pulses = Array.from({ length: 7 }, () => {
    const o = mesh(scene, ring, amber, 0, 0, 0)
    o.visible = false
    return o
  })
  let index = 0,
    time = 0
  const history = []
  const embers = Array.from({ length: 20 }, () => {
    const o = mesh(scene, new T.OctahedronGeometry(1), amber, 0, 0, 0)
    o.visible = false
    o.velocity = new T.Vector3()
    return o
  })
  const up = new T.Vector3(0, 1, 0),
    dir = new T.Vector3(),
    white = lit(0xfff6bc)
  let cursor = 0
  const spark = bladeEmbers((point, velocity, life, speed, hot) => {
    const o = embers[cursor++ % embers.length]
    o.material = hot ? white : amber
    o.visible = true
    o.position.copy(point)
    o.velocity.copy(velocity)
    o.life = life
    o.strength = speed
    alignSpark(o)
  })
  // A newly spawned octahedron must never render at its unit default size.
  function alignSpark(o) {
    o.quaternion.setFromUnitVectors(up, dir.copy(o.velocity).normalize())
    const w = 0.014 * o.strength * Math.min(1, o.life * 10)
    o.scale.set(w, Math.min(0.21, 0.018 + 0.023 * o.velocity.length()), w)
  }
  function updateSparks(d) {
    for (const o of embers)
      if (o.visible) {
        o.life -= d
        if (o.life <= 0) {
          o.visible = false
          continue
        }
        o.position.addScaledVector(o.velocity, d)
        o.velocity.y -= 9.81 * d
        alignSpark(o)
      }
  }
  function pulse(point, type) {
    const o = pulses[index++ % pulses.length]
    o.visible = true
    o.material = type === 'perfect' ? blue : amber
    o.position.copy(point)
    o.position.y += type === 'hit' ? 1.12 : 0.066
    o.rotation.x = type === 'hit' ? 0 : -Math.PI / 2
    o.ttl = type === 'perfect' ? 0.48 : 0.205
    o.life = o.ttl
  }
  const threats = new WeakMap()
  function warn(a) {
    if (!threats.has(a)) {
      const o = mesh(a.root, ring, danger, 0, 0.035, 0)
      o.rotation.x = -Math.PI / 2
      threats.set(a, o)
    }
    const o = threats.get(a)
    o.visible = a.wind > 0
    if (o.visible) o.scale.setScalar(0.65 + (0.5 - a.wind) * 1.7)
  }
  function step(d, attack, heavy) {
    time += d
    updateSparks(d)
    for (const o of pulses)
      if (o.visible) {
        o.life -= d
        o.visible = o.life > 0
        o.scale.setScalar(
          (1 - o.life / o.ttl) * (o.material === blue ? 2.4 : 0.61) + 0.16,
        )
      }
    if (!hero.sword) return
    const phase = attack / (heavy ? 0.78 : 0.43)
    if (phase > 0.26 && phase < 0.87) {
      const near = hero.sword.localToWorld(new T.Vector3(0, 0.27, 0))
      const far = hero.sword.localToWorld(new T.Vector3(0.025, 1.355, 0.037))
      history.unshift({ near, far, t: time })
      if (history.length > 1) spark(history[1], history[0])
    }
    while (
      history.length &&
      (history.length > n || time - history.at(-1).t > 0.128)
    )
      history.pop()
    edge.visible = trace.visible = history.length >= 2
    if (!trace.visible) return
    for (let i = 0; i < n; i++) {
      const { near, far, t } = history[Math.min(i, history.length - 1)]
      const fade = T.MathUtils.smoothstep(1 - (time - t) / 0.128, 0, 1)
      const width = fade * (heavy ? 0.56 : 0.38)
      const rim = fade * (heavy ? 0.058 : 0.034)
      edgePos.setXYZ(
        i * 2,
        far.x + (near.x - far.x) * rim,
        far.y + (near.y - far.y) * rim,
        far.z + (near.z - far.z) * rim,
      )
      edgePos.setXYZ(i * 2 + 1, far.x, far.y, far.z)
      pos.setXYZ(
        i * 2,
        far.x + (near.x - far.x) * width,
        far.y + (near.y - far.y) * width,
        far.z + (near.z - far.z) * width,
      )
      pos.setXYZ(i * 2 + 1, far.x, far.y, far.z)
    }
    edgePos.needsUpdate = true
    edgeGeo.computeVertexNormals()
    pos.needsUpdate = true
    geo.computeVertexNormals()
  }
  return { pulse, step, warn }
}
