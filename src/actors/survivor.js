import * as T from '../../vendor/three/three.js'
import { swing } from '../combat/rules.js'

// Mixer owns locomotion. Restore its last pure sample before adding combat
// offsets so constant tracks never accumulate procedural rotations.
export function survivor(gltf) {
  const body = gltf.scene
  const mesh = body.getObjectByName('SurvivorV1')
  mesh.frustumCulled = false
  mesh.material.map.anisotropy = 4
  const rig = mesh.skeleton
  const bone = (name) => rig.getBoneByName(name)
  const hips = bone('Hips'),
    ch = bone('Spine'),
    arm = bone('UpperArmR'),
    elbow = bone('ForearmR'),
    sword = bone('Sword')
  const mixer = new T.AnimationMixer(body)
  const actions = ['Idle', 'Walk', 'Run'].map((name) =>
    mixer.clipAction(T.AnimationClip.findByName(gltf.animations, name)).play(),
  )
  const base = rig.bones.map((b) => b.quaternion.clone())
  const pos = hips.position.clone()
  let cycle = 0
  function animate(a, dt, speed, { attack, heavy, combo, dodge }) {
    a.gait = T.MathUtils.damp(a.gait, speed, 12, dt)
    const stride = T.MathUtils.smoothstep(a.gait, 0, 2.35)
    const run = T.MathUtils.smoothstep(a.gait, 2.65, 5.6)
    cycle =
      (cycle + dt * T.MathUtils.clamp(a.gait / (2.05 + run * 0.93), 0, 2.15)) %
      1
    a.phase = cycle * Math.PI * 2
    rig.bones.forEach((b, i) => b.quaternion.copy(base[i]))
    hips.position.copy(pos)
    actions[0].weight = 1 - stride
    actions[1].weight = stride * (1 - run)
    actions[2].weight = stride * run
    for (const action of actions.slice(1)) {
      action.timeScale = 0
      action.time = cycle * action.getClip().duration
    }
    mixer.update(dt)
    rig.bones.forEach((b, i) => base[i].copy(b.quaternion))
    pos.copy(hips.position)
    let blend = 0
    if (attack > 0) {
      const { p, q } = swing(attack, heavy)
      blend = T.MathUtils.smoothstep(Math.min(p * 7, (1 - p) * 4), 0, 1)
      if (heavy) hips.rotation.y += q * Math.PI * 2
      const twist = heavy
        ? 0.26 * Math.sin(p * Math.PI * 2)
        : combo * (q - 0.5) * 2.96 * blend
      ch.rotation.y += twist * 0.72
      hips.rotation.y += twist * 0.28
      arm.rotation.x = T.MathUtils.lerp(
        arm.rotation.x,
        1.5 + 0.23 * Math.sin(q * Math.PI),
        blend,
      )
      elbow.rotation.x = T.MathUtils.lerp(elbow.rotation.x, 0.06, blend)
    }
    sword.rotation.set(
      T.MathUtils.lerp(-2.31, -Math.PI, blend),
      0,
      T.MathUtils.lerp(-0.76, 0.03, blend),
    )
    const duck = Math.sin((dodge / 0.32) * Math.PI)
    ch.rotation.x +=
      0.31 * Math.sin(Math.min(1, a.stun / 0.16) * Math.PI) - 0.72 * duck
    hips.position.y -= 0.13 * duck
    for (const k of ['L', 'R']) {
      bone('Thigh' + k).rotation.x += 0.52 * duck
      bone('Shin' + k).rotation.x -= 1.04 * duck
      bone('Foot' + k).rotation.x += 0.52 * duck
    }
  }
  return { body, ch, sword, rig, animate }
}
