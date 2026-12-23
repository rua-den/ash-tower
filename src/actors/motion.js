import { windCloth } from './wardrobe.js'
import { sin, cos, PI, min, max, atan2, clamp, mix } from '../core/math.js'
import { swing } from '../combat/rules.js'
export function pose(a, d, speed, { time, attack, heavy, combo, dodge }) {
  if (a.animate) {
    a.animate(a, d, speed, { attack, heavy, combo, dodge })
    windCloth(a, time, a.gait)
    return
  }
  const { body, ch, arms, legs, neck, head, z, rig, previous } = a
  const follow = 1 - Math.exp(-13 * d)
  a.gait = mix(a.gait, speed, follow)
  const stride = min(1, a.gait / 2.4),
    run = clamp((a.gait - 3) / 2.7, 0, 1)
  a.phase += d * (6.5 + stride * 3.8 + run * 2.8) * min(1, a.gait * 1.65)
  const w = sin(a.phase) * stride,
    t = sin(time * 2.65 + z),
    height = body.position.y
  // Stagger feedback, enemies only. poise.js sets and counts down both timers.
  // The slump eases out over its last quarter second as the enemy recovers.
  const recoil = z && a.flinch > 0 ? min(1, a.flinch / 0.08) : 0,
    slump = z && a.broken > 0 ? min(1, a.broken / 0.25) : 0
  rig.bones.forEach((b, i) => previous[i].copy(b.quaternion))
  body.position.y = 0.919 + 0.005 * t - 0.046 * w * w - 0.028 * run
  body.rotation.set(0, w * 0.066, w * 0.026)
  ch.rotation.set(
    a.stun > 0
      ? 0.32
      : z
        ? -0.35 + t * 0.08
        : -0.02 - a.gait * 0.046 + t * 0.014,
    w * 0.18,
    -w * 0.06,
  )
  if (a.rush && (a.wind || a.rush.left)) {
    ch.rotation.x -= a.wind ? 0.29 : 0.51
    body.position.y -= a.wind ? 0.11 : 0.058
  }
  // Lowered before the leg IK so the knees buckle with the feet planted.
  body.position.y -= 0.16 * slump
  neck.rotation.set(z ? 0.18 : -ch.rotation.x * 0.6, -w * 0.13, 0)
  head.rotation.set(
    z ? 0.09 : 0.02 + t * 0.019,
    z ? 0 : sin(time * 1.3) * 0.047,
    z ? 0.24 * t : -w * 0.032,
  )
  for (let i = 0; i < 2; i++) {
    let side = i ? 1 : -1,
      { arm, el, hand } = arms[i],
      { thigh, knee, foot } = legs[i]
    // Two-link leg IK. The support foot stays on the roof, the other lifts on its return.
    const swing = max(0, cos(a.phase) * side) * stride
    const reach = (0.294 + run * 0.123) * w * side
    const drop = body.position.y - 0.082 - (0.145 + run * 0.136) * swing
    const bend = Math.acos(
      clamp(
        (reach * reach + drop * drop - 0.425 ** 2 - 0.421 ** 2) /
          (2 * 0.425 * 0.421),
        -1,
        1,
      ),
    )
    thigh.rotation.x = atan2(reach, drop) + bend * 0.498
    knee.rotation.x = -bend
    foot.rotation.x = -thigh.rotation.x + bend - swing * 0.4
    arm.rotation.set(
      z
        ? 1.05 +
            0.32 * side +
            t * 0.32 -
            a.wind * 2.4 +
            (a.cd > 1.08 ? 0.78 : 0)
        : -side * w * (0.5 + run * 0.3) - 0.16 * stride + t * 0.022,
      0.02,
      side * (0.14 + 0.04 * stride),
    )
    el.rotation.x = z ? 0.32 : 0.22 + stride * 0.34 + run * 0.31
    if (a.rush && (a.wind || a.rush.left)) {
      arm.rotation.x = a.wind ? 0.16 : 1.26
      arm.rotation.z = side * 0.35
      el.rotation.x = a.wind ? 1.13 : 0.47
    }
    if (a.wave) {
      const raise = Math.min(1, a.wind * 2.6)
      arm.rotation.x = 0.44 + raise * 1.51 + (a.wave.radius ? 0.32 : 0)
      arm.rotation.z = side * (0.21 + 0.41 * raise)
      el.rotation.x = 0.51 + 0.35 * raise
    }
    hand.rotation.x = z ? -0.38 : 0.04 * t
  }
  // After the arm loop, so the slump also replaces wind-up and raised-arm poses.
  if (slump) {
    const sway = sin(time * 4.2 + z)
    ch.rotation.x = mix(ch.rotation.x, -0.85, slump)
    ch.rotation.z = mix(ch.rotation.z, 0.12 * sway, slump)
    neck.rotation.x = mix(neck.rotation.x, -0.4, slump)
    head.rotation.x = mix(head.rotation.x, -0.55, slump)
    head.rotation.z = mix(head.rotation.z, 0.22 * sway, slump)
    arms.forEach(({ arm, el, hand }, i) => {
      const side = i ? 1 : -1
      // Cancel the spine's lean: the arms hang straight down and swing.
      arm.rotation.x = mix(arm.rotation.x, 0.9 + 0.14 * sway * side, slump)
      arm.rotation.z = mix(arm.rotation.z, 0.24 * side, slump)
      el.rotation.x = mix(el.rotation.x, 0.08, slump)
      hand.rotation.x = mix(hand.rotation.x, 0.15, slump)
    })
  }
  // Added on top, so a broken enemy still jolts when struck again.
  if (recoil) {
    ch.rotation.x += 0.5 * recoil
    head.rotation.x += 0.45 * recoil
    arms.forEach(({ arm }, i) => {
      arm.rotation.x -= 0.35 * recoil
      arm.rotation.z += (i ? 0.3 : -0.3) * recoil
    })
  }
  if (!z) {
    a.sword.rotation.set(-2.31, 0, -0.76)
    arms[1].arm.rotation.x *= 0.42
    windCloth(a, time, a.gait)
    arms[0].arm.rotation.x -= 0.09 * run
    arms[0].el.rotation.x += 0.37 * run
    if (attack > 0) {
      const { p, q } = swing(attack, heavy)
      const blend = min(1, p * 8, (1 - p) * 5)
      if (heavy) {
        body.rotation.y = q * PI * 2
        ch.rotation.y = 0.26 * sin(p * PI * 2)
      } else ch.rotation.y = combo * (q - 0.5) * 2.96 * blend
      arms[1].arm.rotation.x = mix(
        arms[1].arm.rotation.x,
        1.48 + 0.23 * sin(q * PI),
        blend,
      )
      arms[1].el.rotation.x = mix(arms[1].el.rotation.x, 0.06, blend)
      a.sword.rotation.set(mix(-2.31, -PI, blend), 0, mix(-0.76, 0.03, blend))
    }
    if (dodge > 0) {
      let duck = sin((dodge / 0.32) * PI)
      ch.rotation.x -= 0.72 * duck
      body.position.y -= 0.17 * duck
      legs[0].thigh.rotation.x += 0.81 * duck
      legs[0].knee.rotation.x -= 0.78 * duck
    }
  }
  body.position.y = mix(height, body.position.y, 1 - Math.exp(-28 * d))
  // A recoil lasts 0.12 s, too short for the usual smoothing to reach it.
  const smooth = 1 - Math.exp(-(recoil ? 60 : attack && !z ? 43 : 26) * d)
  rig.bones.forEach((b, i) => b.quaternion.slerp(previous[i], 1 - smooth))
}
