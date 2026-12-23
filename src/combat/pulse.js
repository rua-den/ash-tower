import * as T from '../../vendor/three/three.js'
export const recharge = 6
export function repel(hero, targets, bounds) {
  for (const mob of targets) {
    const dir = mob.p.clone().sub(hero.p)
    // Bosses keep their windup: the pulse clears a crowd, not a boss fight.
    if (!mob.hp || mob.boss || dir.length() > 4) continue
    if (dir.lengthSq() < 0.001) dir.set(0, 0, -1)
    mob.push = dir.normalize().multiplyScalar(2.3)
    mob.wind = 0
    mob.stun = 0.96
    mob.cd = 1.1
    bounds(mob)
  }
}
export function pulseEffect(scene) {
  const wave = new T.Group()
  for (const color of [0x80ffed, 0xffcc82]) {
    const ring = new T.Mesh(
      new T.RingGeometry(0.965, 1, 64),
      new T.MeshBasicMaterial({
        color,
        transparent: true,
        side: T.DoubleSide,
        depthWrite: false,
      }),
    )
    ring.rotation.x = -Math.PI / 2
    wave.add(ring)
  }
  scene.add(wave)
  wave.visible = false
  return (p, origin, enabled) => {
    wave.visible = p > 0 && enabled
    if (!wave.visible) return
    wave.position.copy(origin)
    wave.children.forEach((ring, i) => {
      const radius = 4 * (1 - (1 - p) ** (i ? 2 : 3))
      ring.position.y = 0.12 + 0.57 * (1 - p) + i * 0.08
      ring.scale.setScalar(radius)
      ring.material.opacity = 1 - p
    })
  }
}
