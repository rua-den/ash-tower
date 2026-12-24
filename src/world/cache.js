import { B, g, iron, brass, gold, lit } from '../core/geometry.js'

export function restoreCaches(data) {
  const opened = Array.isArray(data.opened) ? data.opened : []
  return {
    opened: [...new Set(opened.filter(n => Number.isInteger(n) && n >= 0 && n <= 10))],
    kits: Number.isInteger(data.kits) ? Math.max(0, Math.min(data.kits, 11)) : 0,
  }
}
export function takeCache(s, id) {
  if (s.opened.includes(id)) return false
  s.opened.push(id)
  s.kits++
  Object.assign(s.stock, { mana:100, reserve:90, arrows:18 })
  return true
}
export function heal(s, hero) {
  if (!s.kits || hero.hp <= 0 || hero.hp >= 100) return false
  s.kits--
  hero.hp = Math.min(100, hero.hp + 40)
  return true
}
export function supplyCache(scene, run, hero, zone) {
  const box = g(scene), lid = g(box,0,.47,.34)
  const aqua = lit(0x65ffdf)
  B(box,iron,0,.24,0,1.16,.48,.68)
  B(lid,brass,0,.1,-.34,1.2,.2,.72)
  B(lid,iron,0,.12,-.34,.72,.21,.74)
  for (const x of [-.46,.46]) B(box,brass,x,.23,0,.1,.46,.71)
  for (const z of [-.39,.39]) {
    B(box,aqua,0,.29,z,.31,.09,.04)
    B(box,aqua,0,.29,z,.09,.31,.04)
  }
  const beacon = B(box,gold,0,1.03,0,.15,.15,.15)
  beacon.rotation.z = Math.PI/4
  const s = run.state
  function near() {
    const id = zone(), p = hero.p
    return (id || p.z < 10) && !s.opened.includes(id) &&
      Math.hypot(p.x - 1.18, p.z - (id ? id*240+4.48 : -10.48)) < 2.25
  }
  return {
    near,
    open() {
      if (!near() || !takeCache(s,zone())) return false
      run.save(hero.p)
      return true
    },
    update(t) {
      const id=zone(), opened=s.opened.includes(id)
      box.visible=!!id || hero.p.z < 10
      box.position.set(1.18,id ? -4.8 : 0,id ? id*240+4.48 : -10.48)
      lid.rotation.x=opened ? 1.28 : 0
      beacon.visible=!opened
      beacon.position.y=1.04+.07*Math.sin(t*3)
      beacon.rotation.y=t*2
    }
  }
}
