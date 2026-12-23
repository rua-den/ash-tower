import { sample, activePose } from './weapon-motion.js'
import { reach } from './reach.js'
import { supportPoint } from './gear.js'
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
  const grip = new T.Quaternion().setFromAxisAngle(
    new T.Vector3(1, 0, 0),
    -Math.PI / 2,
  )
  const mixer = new T.AnimationMixer(body)
  const actions = ['Idle', 'Walk', 'Run', 'Sprint'].map((name) =>
    mixer.clipAction(T.AnimationClip.findByName(gltf.animations, name)).play(),
  )
  const base = rig.bones.map((b) => b.quaternion.clone())
  const pos = hips.position.clone()
  const { smoothstep, lerp } = T.MathUtils
  const target = new T.Quaternion(),
    frame = new T.Quaternion(),
    angles = new T.Euler(0, 0, 0, 'YXZ')
  const left = bone('UpperArmL'),
    freeElbow = bone('ForearmL'),
    wrist = bone('HandR')
  const off = bone('HandL'),
    aimLeft = reach(left, freeElbow, off)
  const point = new T.Vector3(),
    tip = new T.Vector3(),
    axis = new T.Vector3(0, 0, -1)
  let breath = 0
  const guardPose = {}
  // Allow forearm pronation around its actual bind axis. Reserve only
  // the last 34 degrees of blade elevation for wrist flexion.
  const shaft = wrist.position.clone().normalize()
  const projected = new T.Vector3(),
    perp = new T.Vector3()
  const reference = axis
    .clone()
    .addScaledVector(shaft, -axis.dot(shaft))
    .normalize()
  const twist = new T.Quaternion(),
    bend = new T.Quaternion()
  function pose(joint, x, y, z, weight) {
    joint.quaternion.slerp(target.setFromEuler(angles.set(x, y, z)), weight)
  }
  // Sample only the active one-shot. The game clock controls contact,
  // so a dropped frame never delays a slash relative to its hit window.
  const layers = new Map()
  for (const clip of gltf.animations) {
    if (!/^(Brake|Pivot|Slash)/.test(clip.name)) continue
    const tracks = clip.tracks
      .filter(
        (t) => t.name === 'Hips.position' || t.name.endsWith('.quaternion'),
      )
      .map((t) => {
        const [name, prop] = t.name.split('.')
        return {
          lower: /^(Hips|Thigh|Shin|Foot)/.test(name),
          joint: bone(name),
          position: prop === 'position',
          sample: t.createInterpolant(),
        }
      })
    layers.set(clip.name, { tracks, duration: clip.duration })
  }
  const offset = new T.Vector3()
  function layer(name, progress, amount, moving = 0) {
    const clip = layers.get(name)
    if (!clip || amount <= 0) return
    for (const t of clip.tracks) {
      const value = t.sample.evaluate(progress * clip.duration)
      // Keep the supporting foot planted during a running cut. Pass the
      // missing pelvic twist into the spine to preserve the blade arc.
      const w = t.lower ? amount * (1 - moving) : amount
      if (t.position) hips.position.lerp(offset.fromArray(value), w)
      else t.joint.quaternion.slerp(target.fromArray(value), w)
    }
  }
  let brake = 1,
    pivot = 1,
    support = 'R',
    turnSide = 'L',
    armed = false,
    turning = false
  let cycle = 0,
    follow = 0,
    lean = 0,
    driveLean = 0,
    guardMix = 0,
    lastSide = 0
  function animate(a, dt, speed, { attack, heavy, combo, dodge }) {
    a.gait = T.MathUtils.damp(a.gait, speed, speed > a.gait ? 18 : 24, dt)
    const stride = smoothstep(a.gait, 0, 1.35)
    const run = smoothstep(a.gait, 1.25, 3.3)
    const sprint = smoothstep(a.gait, 3.45, 5.7)
    // Length per cycle comes from the planted section of each Blender path.
    const metres = lerp(1.07, lerp(2.3, 3.1, sprint), run)
    cycle = (cycle + dt * Math.min(1.95, speed / metres)) % 1
    a.phase = cycle * Math.PI * 2
    rig.bones.forEach((b, i) => b.quaternion.copy(base[i]))
    hips.position.copy(pos)
    actions[0].weight = 1 - stride
    actions[1].weight = stride * (1 - run)
    actions[2].weight = stride * run * (1 - sprint)
    actions[3].weight = stride * run * sprint
    for (const action of actions.slice(1)) {
      action.timeScale = 0
      action.time = cycle * action.getClip().duration
    }
    mixer.update(dt)
    rig.bones.forEach((b, i) => base[i].copy(b.quaternion))
    pos.copy(hips.position)
    const free = !(attack || dodge || a.cast || a.stun)
    if (speed > 2.35) armed = true
    if (armed && speed < 1.85) {
      armed = false
      if (free) {
        support = Math.cos(a.phase - 0.5) > 0 ? 'R' : 'L'
        brake = 0
      }
    }
    const rate = a.turnRate || 0
    if (
      free &&
      speed > 1.4 &&
      Math.abs(rate) > 4 &&
      (!turning || rate > 0 !== (turnSide === 'L'))
    ) {
      pivot = 0
      turnSide = rate > 0 ? 'L' : 'R'
      turning = true
    }
    if (Math.abs(rate) < 2) turning = false
    brake = Math.min(1, brake + dt / 0.46)
    pivot = Math.min(1, pivot + dt / 0.36)
    const stopWeight =
      smoothstep(brake, 0, 0.2) *
      (1 - smoothstep(brake, 0.62, 1)) *
      (1 - smoothstep(speed, 1, 2.8))
    layer('Brake' + support, brake, stopWeight)
    layer(
      'Pivot' + turnSide,
      pivot,
      0.68 *
        Math.sin(Math.PI * pivot) *
        (1 - stopWeight) *
        smoothstep(speed, 0.4, 2.4),
    )
    lean = T.MathUtils.damp(
      lean,
      T.MathUtils.clamp(a.turnRate || 0, -5, 5) * run * 0.037,
      9,
      dt,
    )
    ch.rotation.z += lean
    bone('Neck').rotation.z -= lean * 0.47
    // Stagger the torso, shoulder and sword response instead of rotating the
    // whole silhouette on the same frame as a direction change.
    driveLean = T.MathUtils.damp(
      driveLean,
      T.MathUtils.clamp((speed - a.gait) * 0.13, -0.14, 0.2),
      11,
      dt,
    )
    guardMix = T.MathUtils.damp(guardMix, run, 10, dt)
    ch.rotation.x -= driveLean
    const pump = Math.sin(a.phase - 0.47) * run
    bone('Head').rotation.x += driveLean * 0.57
    ch.rotation.y -= pump * 0.049
    left.rotation.z -= 0.073 * pump
    wrist.rotation.y += 0.092 * pump
    arm.rotation.x -= 0.105 * Math.sin(a.phase - 0.69) * run
    const { p, q } = swing(attack, heavy)
    // Carry the finishing guard into a reverse cut instead of snapping back
    // to the idle stance between taps. Spin has a separate recovery.
    if (attack > 0 && !heavy && p > 0.55) {
      lastSide = combo
      follow = 0.35
    }
    if (dodge > 0 || a.cast || (heavy && attack > 0))
      follow = Math.max(0, follow - dt * 2.4)
    follow = Math.max(0, follow - dt)
    const carry = smoothstep(follow, 0, 0.23)
    const cut =
      attack > 0 ? smoothstep(p, 0, 0.19) * (1 - smoothstep(p, 0.7, 1)) : 0
    const baked = !heavy && layers.has('SlashL')
    const blend = lerp(carry, 1, cut)
    const weight = baked ? 0 : blend
    const spin = heavy && attack > 0 ? q * 2 * Math.PI : 0
    const sweep = heavy ? 0.24 * Math.sin(p * 2 * Math.PI) : combo * (q * 2 - 1)
    const side = lerp(lastSide, sweep, cut)
    const height = heavy ? 0 : side * 0.42
    const windup = attack > 0 ? Math.sin(Math.PI * smoothstep(p, 0, 0.34)) : 0
    const recoil =
      attack > 0 ? Math.sin(Math.PI * smoothstep(p, 0.43, 0.89)) : 0
    a.cut = { side, weight: blend, windup, recoil }
    const drive = weight * Math.sin(q * Math.PI)
    // Shoulders lead the cut. Open the elbow through contact, keep the
    // free arm out of the blade path and settle into the supporting leg.
    hips.rotation.y += spin - 0.37 * side * weight
    hips.position.y -= weight * 0.074 + drive * 0.026
    hips.position.z += 0.03 * windup - drive * 0.079
    hips.position.x += side * 0.046 * weight
    pose(
      ch,
      -0.14 - 0.12 * drive + 0.1 * windup - 0.08 * recoil,
      -0.57 * side + 0.08 * combo * drive,
      0.17 * side,
      weight,
    )
    pose(bone('Neck'), 0.12, 0.55 * side, -0.14 * side, weight)
    pose(arm, 1.39 + height, -0.48 * side, 0.17 + 0.24 * side, weight)
    pose(
      elbow,
      0.12 + 0.46 * side * side + 0.17 * windup + 0.12 * recoil,
      0,
      -0.12,
      weight,
    )
    pose(wrist, 0.06, -0.12 * side, 0.13 * side, weight)
    pose(left, -0.4 + 0.26 * side, 0.4, -0.49 - 0.25 * drive, weight)
    pose(freeElbow, 1.07 - 0.39 * drive, 0, 0.23, weight)
    const duck = Math.sin(smoothstep(dodge, 0, 0.32) * Math.PI)
    const cast = 1 - (a.cast || 0)
    const thrust = smoothstep(cast, 0, 0.29) * (1 - smoothstep(cast, 0.38, 1))
    // Open palm cast and low, tucked evasion each have their own recovery.
    pose(left, 1.77, -0.12, -0.17, thrust)
    pose(freeElbow, 0.1, 0, 0, thrust)
    pose(arm, -0.53, 0.24, 0.4, thrust)
    pose(ch, -0.22, 0.49, -0.09, thrust)
    pose(arm, -0.66, -0.14, 0.36, duck)
    pose(left, 0.71, -0.28, -0.19, duck)
    pose(freeElbow, 1.21, 0.1, 0.13, duck)
    bone('Neck').rotation.x += 0.39 * duck
    ch.rotation.z += 0.21 * duck
    // Low outside guard standing, point trailing clear of the legs in a run.
    // Resolve the desired blade direction in the hand's frame.
    breath = (breath + dt / 3.3) % 1
    a.breath = breath
    const stance = sample(guardPose, 'sword', breath)
    const relax =
      (1 - run) * (1 - blend) * (1 - duck) * (1 - thrust) * (1 - stopWeight)
    if (!a.weapon || a.weapon === 'sword') {
      pose(arm, stance.arm, stance.sweep, stance.out, relax)
      pose(elbow, stance.elbow, 0, stance.roll, relax)
      ch.rotation.y += stance.turn * relax
      ch.rotation.z += stance.bank * relax
    }
    const guard =
      0.68 +
      stance.turn * relax +
      1.755 * guardMix +
      0.165 * sprint +
      0.09 * run * Math.sin(a.phase - 0.4)
    const yaw = lerp(guard, 1.57 * side - 0.11, weight)
    const elevation = lerp(
      -0.31 +
        stance.lean * relax -
        0.12 * guardMix +
        0.09 * run +
        0.24 * duck +
        0.17 * thrust +
        0.057 * run * Math.cos(a.phase - 0.6),
      0.48 * side - 0.12 + 0.08 * windup - 0.09 * recoil,
      weight,
    )
    ch.rotation.x +=
      0.31 * Math.sin(Math.min(1, a.stun / 0.16) * Math.PI) - 0.72 * duck
    hips.position.y -= 0.13 * duck + 0.044 * thrust
    for (const k of ['L', 'R']) {
      const step = (k === 'L' ? 0.23 : -0.23) * weight
      const crouch = 0.52 * duck + 0.2 * thrust + 0.25 * weight + 0.082 * drive
      bone('Thigh' + k).rotation.x += crouch + step
      bone('Shin' + k).rotation.x -= 2 * crouch
      bone('Foot' + k).rotation.x += crouch - step
    }
    frame
      .copy(hips.quaternion)
      .multiply(ch.quaternion)
      .multiply(arm.quaternion)
      .multiply(elbow.quaternion)
      .multiply(wrist.quaternion)
    target.setFromEuler(
      angles.set(elevation - Math.PI / 2, spin - yaw, 0.28 * side * weight),
    )
    sword.quaternion.copy(frame.invert()).multiply(target)
    if (baked && blend > 0) {
      const direction = attack > 0 ? combo : lastSide
      const moving = smoothstep(a.gait, 0.3, 2.05)
      layer(
        direction < 0 ? 'SlashL' : 'SlashR',
        attack > 0 ? p : 1,
        blend,
        moving,
      )
      ch.rotation.y -= 0.34 * side * moving * blend
      ch.rotation.z += 0.054 * pump * blend
      left.rotation.x += 0.24 * pump * blend
      freeElbow.rotation.x -= 0.11 * pump * blend
    }
    const air = a.tuck || 0,
      land = a.land || 0,
      shot = a.shot || 0
    if (air || land) {
      const lead = Math.cos(a.phase)
      for (const k of ['L', 'R']) {
        const front = k === 'L' ? -lead : lead
        pose(bone('Thigh' + k), 0.67 + 0.41 * front, 0, 0, air)
        pose(bone('Shin' + k), -1.18 + 0.24 * front, 0, 0, air)
        pose(bone('Foot' + k), 0.1 - 0.18 * front, 0, 0, air)
        bone('Thigh' + k).rotation.x += 0.29 * land
        bone('Shin' + k).rotation.x -= 0.58 * land
        bone('Foot' + k).rotation.x += 0.29 * land
      }
      hips.position.y -= 0.096 * land
      ch.rotation.x -= 0.14 * land + 0.1 * air
      left.rotation.z -= 0.4 * air * (1 - blend)
    }
    if (shot) {
      pose(left, 1.46, 0.1, -0.11, shot)
      pose(freeElbow, 0.18, 0, 0, shot)
      ch.rotation.y += 0.32 * shot
      ch.rotation.x += 0.08 * shot
    }
    if (a.weapon && a.weapon !== 'sword') {
      const book = a.weapon === 'book',
        bow = a.weapon === 'bow'
      const kick = a.kick || 0
      const motion = activePose(a)
      const { draw, tilt, chant, release } = motion
      ch.rotation.x += motion.lean
      ch.rotation.y += motion.turn
      ch.rotation.z += motion.bank
      bone('Neck').rotation.y -= motion.turn * 0.72
      bone('Neck').rotation.x -= motion.lean * 0.6
      pose(
        arm,
        motion.arm -
          kick * 0.09 +
          0.037 * pump -
          (book || bow ? 0 : 0.24 * (1 - tilt)),
        motion.sweep,
        motion.out,
        1,
      )
      pose(
        elbow,
        motion.elbow - 0.03 * pump + (book || bow ? 0 : 0.24 * (1 - tilt)),
        0,
        motion.roll,
        1,
      )
      // Keep the right knuckles perpendicular to the forearm during the
      // lift. The separate weapon pivot retains aim when the wrist rolls.
      wrist.rotation.set(
        book ? -0.14 * chant : 0.07 * draw,
        0.12 * tilt - 0.09 * draw,
        0.19 * tilt + 0.05 * chant,
      )
      frame.copy(hips.quaternion).multiply(ch.quaternion)
      target.setFromEuler(
        angles.set(
          (a.pitch || 0) +
            kick * 0.08 +
            0.24 * tilt +
            (book ? 0.32 - 0.2 * chant : 0),
          bow ? -0.41 - 0.16 * draw : 0.32 * tilt,
          bow ? -0.2 + 0.14 * draw : -0.58 * tilt + 0.08 * chant,
        ),
      )
      const local = frame.invert().multiply(target)
      sword.quaternion
        .copy(wrist.quaternion)
        .invert()
        .multiply(target.copy(elbow.quaternion).invert())
        .multiply(target.copy(arm.quaternion).invert())
        .multiply(local)
      point
        .copy(sword.position)
        .applyQuaternion(wrist.quaternion)
        .add(wrist.position)
        .applyQuaternion(elbow.quaternion)
        .add(elbow.position)
        .applyQuaternion(arm.quaternion)
        .add(arm.position)
      supportPoint(tip, a.weapon, motion).applyQuaternion(local)
      point.add(tip)
      off.rotation.set(
        0.08 + 0.23 * chant - 0.17 * release,
        -0.2 * draw - 0.18 * tilt,
        0.18 * tilt + 0.21 * chant,
      )
      aimLeft(point)
    } else {
      tip
        .set(0, 1, 0)
        .applyQuaternion(sword.quaternion)
        .applyQuaternion(wrist.quaternion)
      projected.copy(tip).addScaledVector(shaft, -tip.dot(shaft)).normalize()
      const angle = Math.atan2(
        perp.crossVectors(reference, projected).dot(shaft),
        reference.dot(projected),
      )
      twist.setFromAxisAngle(shaft, angle)
      elbow.quaternion.multiply(twist)
      tip.applyQuaternion(twist.invert())
      bend.setFromUnitVectors(axis, tip)
      const flex = 2 * Math.acos(Math.min(1, bend.w))
      wrist.quaternion
        .identity()
        .slerp(bend, Math.min(1, 0.59 / Math.max(0.001, flex)))
      elbow.quaternion.multiply(
        bend.multiply(target.copy(wrist.quaternion).invert()),
      )
      sword.quaternion.copy(grip)
    }
  }
  return { body, ch, sword, rig, animate }
}
