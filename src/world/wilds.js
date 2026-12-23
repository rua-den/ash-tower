// Static architecture is built once per active day, batched for WebGL and detached on travel.
import * as T from '../../vendor/three/three.js'
import { g, B, Y, E, lit, brass, iron, black } from '../core/geometry.js'
import { sign } from './alley.js'
import { batchStatic } from '../render/batch.js'
import { habitat, shelter, isSurge, CANTOR_HP, TREE_HP } from './expedition.js'
import { bellKeeper } from '../combat/bell.js'
import { warden } from '../combat/warden.js'
import { rammer } from '../combat/ram.js'
import { mutant } from '../combat/rail.js'
const leaf = 0x4a7751,
  bark = 0x69513a,
  jade = lit(0x79ebc1),
  gold = lit(0xe8b469),
  violet = lit(0xbe82ed),
  tide = lit(0x67c6d0)
export function wilds(scene, gpu, x, crown = false) {
  const z = crown ? 1920 : 1680,
    len = crown ? 30 : 43,
    cfg = habitat(x),
    root = g(scene),
    hall = g(scene, 0, -4.8, z),
    walls = []
  hall.userData.fixed = true
  hall.updateWorldMatrix(true, false)
  const barrier = (x, zz, w, h, d, color) => {
    const o = B(hall, color, x, h / 2, zz, w, h, d)
    walls.push(new T.Box3().setFromObject(o).expandByScalar(0.12))
  }
  for (const s of [-1, 1])
    barrier(s * 7.55, len / 2, 0.55, 3.6, len + 4, crown ? iron : 0x475b48)
  barrier(0, -1.6, 15.5, 3, 0.5, iron)
  barrier(0, len + 0.6, 15.5, 5, 0.5, crown ? 0x524a6b : 0x415e41)
  B(hall, crown ? 0x383448 : 0x575647, 0, -0.17, len / 2, 15.3, 0.34, len + 4)
  const recovery = g(root, 0, -4.8, z),
    hazard = g(root, 0, -4.8, z)
  const prize = g(root, 0, -4.8, z)
  const entry = crown ? '03 / ĐÀI QUAN TRẮC' : '02 / RỪNG CHÌM'
  sign(hall, entry, 0, 4, len, 8, 1, '#263c38')
  if (crown) {
    for (let j = 0; j < 4; j++)
      for (const s of [-1, 1]) {
        const xx = s * (5.6 - j * 0.16),
          zz = 4 + j * 6
        Y(hall, 0x4e4962, xx, 2, zz, 1.3, 4, 1.3)
        Y(hall, brass, xx, 4.1, zz, 1.47, 0.25, 1.47)
        E(hall, violet, xx, 4.64, zz, 0.24, 0.48, 0.24)
      }
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6
      B(
        hall,
        brass,
        Math.sin(a) * 2.5,
        0.13,
        26 + Math.cos(a) * 2.5,
        0.2,
        0.18,
        0.44,
      ).rotation.y = a
    }
    Y(hall, black, 0, 0.42, 27, 2.1, 0.84, 2.1)
    E(hall, violet, 0, 1.65, 27, 0.45, 0.98, 0.45)
    sign(hall, 'RỪNG CHÌM', 0, 1.8, -1.22, 2.7, 0.66, '#344e48')
  } else {
    // One neighbourhood overgrown by the forest. Players can read the safe ledges without a HUD.
    for (let j = 0; j < 6; j++)
      for (const s of [-1, 1]) {
        const xx = s * (6.65 + (j % 2) * 0.22),
          zz = 6 + j * 5
        Y(hall, bark, xx, 1.85, zz, 0.58, 3.7, 0.62).rotation.z = s * 0.12
        E(hall, j % 2 ? leaf : 0x64855b, xx, 4.07, zz, 1.95, 1.32, 1.93)
        B(hall, brass, s * 6.6, 1.45, zz + 0.8, 0.19, 0.22, 0.12)
      }
    for (let j = 0; j < 4; j++) {
      const zz = 12 + j * 4.6
      B(hall, 0x8a7968, -6.49, 1.4, zz, 1.58, 2.8, 3.6)
      B(hall, 0x9b6856, -5.31, 2.99, zz, 3.83, 0.16, 3.95).rotation.z = -0.07
      B(hall, 0x596360, 5, 0.09, zz, 3.9, 0.18, 4.5)
      B(hall, brass, 3.08, 0.23, zz, 0.1, 0.07, 4.46)
      if (cfg.id === 'wet') B(hazard, 0x36606d, 0, 0.022, zz, 5.2, 0.039, 4.49)
      if (cfg.id === 'spore')
        for (let n = 0; n < 3; n++)
          E(hazard, violet, -3.6 + n * 2, 0.32, zz, 0.25, 0.37, 0.24)
      E(recovery, 0x7eb86c, -2.8 + j * 0.32, 0.14, zz, 0.47, 0.2, 0.39)
    }
    // Forge, return cable and bedroll form a distinct, readable base.
    Y(hall, iron, -4.6, 0.38, 5.4, 1.15, 0.76, 1.15)
    B(hall, gold, -4.6, 0.82, 5.4, 0.77, 0.13, 0.59)
    B(hall, 0x9b8a64, 4.6, 0.11, 5.4, 1.52, 0.22, 1.03)
    sign(hall, 'LÒ RÈN', -4.6, 1.64, 5.95, 1.66, 0.43, '#70513c')
    sign(hall, 'TRẠI', 4.6, 1.48, 5.95, 1.36, 0.42, '#44533e')
    sign(hall, 'CÁP / VỀ KHO', 0, 1.77, -1.25, 2.9, 0.56, '#334d45')
    sign(hall, 'LÊN ĐÀI', -3.8, 2.07, 40.5, 2.08, 0.51, '#524965')
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2
      Y(
        hall,
        bark,
        Math.cos(a) * 1.28,
        0.65,
        40 + Math.sin(a) * 1.28,
        0.24,
        1.3,
        0.24,
      ).rotation.z = 0.21 * Math.cos(a)
    }
    E(prize, jade, 0, 1.22, 40, 0.39, 0.58, 0.39)
  }
  if (gpu) batchStatic(hall, [], true)
  return {
    hall,
    root,
    walls,
    update() {
      recovery.visible = x.guardian
      prize.visible = x.guardian && !x.gathered
      hazard.visible = !x.guardian && !(cfg.id === 'spore' && x.source)
    },
    dispose(pack) {
      hall.traverse((o) => {
        if (o.isInstancedMesh) {
          o.dispose()
          if (o.instanceColor) o.material.dispose()
        }
        if (o.material?.map?.isCanvasTexture && o.geometry?.isBufferGeometry) {
          o.material.map.dispose()
          o.material.dispose()
          o.geometry.dispose()
        }
      })
      for (const a of pack) {
        a.root.traverse((o) => {
          if (o.isSkinnedMesh) {
            o.geometry.dispose()
            if (o.material.vertexColors) o.material.dispose()
          }
        })
        a.rig?.dispose()
        for (const o of [a.warning, a.mark])
          if (o?.geometry?.type === 'RingGeometry') {
            o.geometry.dispose()
            if (a.kind === 'elder' || a.kind === 'rift') o.material.dispose()
          }
      }
    },
  }
}
export function encounter(x, crown) {
  if (crown)
    return isSurge(x)
      ? [
          ['charger', -2, 1933],
          ['bell', 2, 1938],
          ['rift', 0, 1942],
        ]
      : x.summit
        ? []
        : [
            ['bell', -2, 1934],
            ['charger', 2, 1938],
            ['rift', 0, 1943],
          ]
  if (x.guardian) return []
  if (x.hunt) return [['elder', 0, 1714]]
  return {
    dry: [
      ['rat', -2, 1695],
      ['runner', 3, 1699],
      ['rat', 1, 1702],
      ['runner', -2, 1709],
    ],
    wet: [
      ['lurker', -1.5, 1695],
      ['lurker', 2, 1701],
      ['spitter', -3, 1709],
    ],
    spore: [
      ['spider', -2, 1696],
      ['spider', 3, 1702],
      ...(!x.source ? [['nest', 0, 1708]] : []),
    ],
  }[habitat(x).id]
}
export function dress(a, kind, root) {
  if (kind === 'cantor') {
    bellKeeper(a, root, true)
    a.kind = 'cantor'
    a.hp = a.cap = CANTOR_HP
    a.root.scale.setScalar(1.72)
    for (const s of [-1, 1]) {
      const rod = B(a.ch, brass, s * 0.3, 0.28, 0, 0.055, 0.84, 0.055)
      rod.rotation.z = -s * 0.26
      E(a.head, jade, s * 0.16, 0.23, 0, 0.09, 0.18, 0.09)
    }
  } else if (kind === 'elder' || kind === 'rift') {
    warden(a)
    a.kind = kind
    a.hp = a.cap = kind === 'elder' ? TREE_HP : 84
    a.root.scale.setScalar(kind === 'elder' ? 1.67 : 1.81)
    for (const s of [-1, 1]) {
      const pr = Y(
        a.head,
        kind === 'elder' ? bark : brass,
        s * 0.2,
        0.3,
        0,
        0.1,
        0.57,
        0.1,
      )
      pr.rotation.z = -s * 0.48
      E(
        a.ch,
        kind === 'elder' ? jade : violet,
        s * 0.2,
        0.44,
        -0.15,
        0.13,
        0.23,
        0.1,
      )
    }
  } else if (kind === 'charger') rammer(a, root)
  else if (kind === 'bell') bellKeeper(a, root)
  else if (kind === 'nest') {
    mutant(a, 'spitter', root)
    a.kind = 'nest'
    a.hp = 14
    a.root.scale.set(1.17, 0.8, 1.17)
    for (const s of [-1, 1])
      E(a.ch, violet, s * 0.24, 0.26, 0, 0.21, 0.28, 0.21)
  } else {
    mutant(
      a,
      ['rat', 'spider'].includes(kind)
        ? 'runner'
        : kind === 'lurker'
          ? 'spitter'
          : kind,
      root,
    )
    a.ecoKind = kind
    if (kind === 'rat' || kind === 'spider') {
      a.root.scale.set(0.96, 0.52, 1.25)
      for (const s of [-1, 1])
        for (let i = 0; i < 3; i++)
          B(
            a.ch,
            kind === 'rat' ? bark : 0x6c4d85,
            s * 0.32,
            0.12,
            -0.17 + i * 0.16,
            0.5,
            0.09,
            0.07,
          ).rotation.z = s * 0.27
    }
    if (kind === 'lurker') {
      a.root.scale.set(1.14, 0.66, 1.28)
      E(a.ch, tide, 0, 0.49, 0.06, 0.13, 0.21, 0.37)
    }
  }
  a.home = a.p.clone()
  a.home.y = a.p.y = -4.8
  return a
}
export function forestAlert(a, p, x, noisy, near) {
  if (p.z < 1689) return false // No pursuit into the extraction/crafting camp.
  if (a.kind === 'nest') return true
  if (a.ecoKind === 'rat' || a.ecoKind === 'runner')
    return !shelter(p, 'dry') && (noisy || near < 3)
  if (a.ecoKind === 'lurker') return !shelter(p, 'wet') && near < 8
  return !(a.ecoKind === 'spider' && x.source)
}
