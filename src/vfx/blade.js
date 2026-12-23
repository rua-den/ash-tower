import * as T from '../../vendor/three/three.js'
import { arcPoint } from '../../vendor/eteru/arc.js'
import { swing } from '../combat/rules.js'

export function blade(root, compact) {
  const steps = compact ? 18 : 36
  function ribbon(color, opacity, width, radius) {
    const geometry = new T.BufferGeometry()
    const pos = new T.BufferAttribute(
      new Float32Array((steps + 1) * 6),
      3,
    ).setUsage(T.DynamicDrawUsage)
    geometry.setAttribute('position', pos)
    const triangles = []
    for (let j = 0; j < steps * 2; j += 2)
      triangles.push(j, j + 1, j + 2, j + 2, j + 1, j + 3)
    geometry.setIndex(triangles)
    const material = new T.MeshBasicMaterial({
      color,
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    })
    const mesh = new T.Mesh(geometry, material)
    mesh.frustumCulled = false
    mesh.position.y = 1.13
    root.add(mesh)
    return (progress, heavy, combo) => {
      mesh.visible = progress > 0.04 && progress < 0.99
      if (!mesh.visible) return
      material.opacity = opacity * Math.sin(progress * Math.PI)
      const direction = heavy ? 1 : combo
      for (let i = 0; i <= steps; i++) {
        const f = i / steps
        const angle =
          direction *
          ((progress - 0.5) * (heavy ? Math.PI * 2 : 2.96) -
            (1 - f) * (heavy ? 3.4 : 1.55))
        arcPoint(
          angle,
          (heavy ? 2.67 : 2.07) * radius,
          width * f * (heavy ? 1.35 : 1),
          heavy ? 0.075 : combo * 0.31,
          pos.array,
          i * 6,
        )
      }
      pos.needsUpdate = true
      geometry.computeVertexNormals()
    }
  }
  const layers = [
    ribbon(0xff6818, 0.47, 0.27, 0.99),
    ribbon(0xffedb5, 0.94, 0.058, 1),
  ]
  if (!compact) layers.push(ribbon(0xff9736, 0.64, 0.021, 1.045))
  return (attack, heavy, combo) => {
    const { q } = swing(attack, heavy)
    for (const update of layers) update(q, heavy, combo)
  }
}
