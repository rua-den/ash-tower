import { response } from './response.js'
import { r, V } from '../core/math.js'
import { B, lit, orange, gold } from '../core/geometry.js'
import { blade } from './blade.js'
import * as T from '../../vendor/three/three.js'
export function effects(scene, hero, compact, gpu = false) {
  let enabled = true
  // Only the legacy rig needs a synthetic arc. Survivor samples the sword itself.
  const slash = hero.animate ? null : blade(hero.root, compact)
  const react = response(scene, hero),
    ice = lit(0x88edff)
  const pool = Array.from({ length: compact ? 76 : 158 }, () => {
    const o = B(scene, gold, 0, 0, 0, 0.025, 0.025, 0.025)
    o.visible = false
    o.vel = new V()
    o.life = 0
    return o
  })
  const ash = lit(0x443d3c)
  let index = 0,
    dust = 0
  function burst(pos, kind) {
    if (!enabled) return
    if (kind === 'perfect' || kind === 'hit') react.pulse(pos, kind)
    const smoke = kind === 'ash',
      dash = kind === 'dash'
    const count = dash ? 3 : smoke ? (compact ? 22 : 44) : compact ? 9 : 16
    for (let i = 0; i < count; i++) {
      const o = pool[index++ % pool.length]
      o.visible = true
      o.position.copy(pos)
      o.position.y += dash ? 0.09 : smoke ? 0.12 + r() * 1.44 : 1 + r() * 0.35
      o.material =
        kind === 'perfect'
          ? ice
          : smoke && i % 3
            ? ash
            : dash || i % 2
              ? orange
              : gold
      o.vel
        .set(r() - 0.5, r(), r() - 0.5)
        .multiplyScalar(smoke ? 2.4 : dash ? 1.3 : 6)
      o.scale.set(0.025, smoke ? 0.065 : dash ? 0.04 : 0.115, 0.023)
      o.life = o.total = smoke ? 0.55 + r() * 0.64 : 0.18 + r() * 0.18
      o.gravity = smoke ? -0.26 : 8
    }
  }
  const motes = Array.from({ length: compact ? 35 : 85 }, () => {
    let o = B(
      scene,
      r() > 0.5 ? orange : gold,
      r() * 30 - 15,
      r() * 10,
      r() * 32 - 19,
      0.017,
      0.055,
      0.015,
    )
    o.rotation.z = -0.6
    return o
  })

  // Ash and strike particles share a box. Submit one instanced mesh on
  // WebGL, retaining the same simulation and individual CPU fallback meshes.
  const particles = [...motes, ...pool]
  let batch
  if (gpu) {
    batch = new T.InstancedMesh(
      pool[0].geometry,
      new T.MeshBasicMaterial({ side: T.DoubleSide }),
      particles.length,
    )
    batch.frustumCulled = false
    batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
    batch.count = 0
    for (const o of particles) scene.remove(o)
    scene.add(batch)
  }
  function flush() {
    if (!batch) return
    let count = 0
    for (const o of particles) {
      if (!o.visible) continue
      o.updateMatrix()
      batch.setMatrixAt(count, o.matrix)
      batch.setColorAt(count++, o.material.color)
    }
    batch.count = count
    if (count) {
      batch.instanceMatrix.needsUpdate = true
      batch.instanceColor.needsUpdate = true
    }
  }

  function update(d, attack, heavy, combo, dodge) {
    slash?.(enabled ? attack : 0, heavy, combo)
    react.step(d, enabled ? attack : 0, heavy)
    dust -= d
    if (dodge > 0 && dust <= 0) {
      burst(hero.p, 'dash')
      dust = 0.032
    }
    for (const o of pool) {
      if (!o.visible) continue
      o.life -= d
      if (o.life <= 0) {
        o.visible = false
        continue
      }
      o.vel.y -= o.gravity * d
      o.position.addScaledVector(o.vel, d)
      o.rotation.z += d * 7
      o.scale.y *= Math.max(0, 1 - d / (o.life + d))
    }
    for (let o of motes) {
      o.position.x += d * 0.66
      o.position.y += d * 0.32
      if (o.position.x > 15) o.position.x = -15
      if (o.position.y > 10) o.position.y = 0
    }
  }
  return {
    burst,
    update,
    flush,
    warn: react.warn,
    get enabled() {
      return enabled
    },
    toggle() {
      enabled = !enabled
      for (const o of motes) o.visible = enabled
    },
  }
}
