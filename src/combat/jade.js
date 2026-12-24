import { B, Y, lit, brass, black } from '../core/geometry.js'
import { rammer } from './ram.js'
export const jadeHP = 132
export const shard = {
  id: 'shard', name: 'Tinh Tú', label: 'Bắn sao',
  range: 29, delay: 0.32, damage: 5, color: 0x97eaff,
}
// Count consecutive hits on the same living target. Misses break the streak.
export function starPower(meter, target) {
  meter.count = target && target === meter.target ? (meter.count + 1) % 3 : target ? 1 : 0
  meter.target = target
  return target && !meter.count ? 14 : shard.damage
}
const ice = lit(shard.color), green = lit(0x49ffae)
export function jadeBeast(a, root, boss = false) {
  rammer(a, root, boss)
  a.kind = boss ? 'guardian' : 'wisp'
  a.hp = boss ? jadeHP : 11
  a.rageAt = jadeHP / 2
  a.rush.width = boss ? 1.23 : 0.68
  const glow = boss ? green : ice
  if (!boss) a.root.scale.set(0.86, 1.14, 0.86)
  for (const s of [-1, 1]) {
    for (let i = 0; i < (boss ? 4 : 2); i++) {
      const x = s * (0.19 + i * 0.097)
      B(a.ch, i % 2 ? brass : glow, x, 0.51, 0.17,
        0.084, 0.85 - i * 0.08, 0.1).rotation.z = -s * (0.33 + i * 0.21)
    }
  }
  B(a.ch, black, 0, 0.29, -0.17, 0.31, 0.31, 0.06).rotation.z = 0.785
  B(a.ch, glow, 0, 0.29, -0.215, 0.22, 0.22, 0.05).rotation.z = 0.785
  if (boss) Y(a.head, brass, 0, 0.34, 0, 0.52, 0.08, 0.52)
  return a
}
