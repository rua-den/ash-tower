import { Matrix4 } from '../../vendor/three/three.js'

// Precompose the bone matrices once per pose instead of repeating the bind
// transforms for each weighted vertex in the software rasterizer.
const palettes = new WeakMap()
export function skinPositions(mesh) {
  const {
    skeleton,
    geometry: { attributes: a },
  } = mesh
  let entry = palettes.get(mesh)
  if (!entry) {
    entry = {
      palette: skeleton.bones.map(() => new Matrix4()),
      out: new Float32Array(a.position.count * 3),
    }
    palettes.set(mesh, entry)
  }
  const { palette, out } = entry
  for (let b = 0; b < palette.length; b++)
    palette[b]
      .multiplyMatrices(mesh.bindMatrixInverse, skeleton.bones[b].matrixWorld)
      .multiply(skeleton.boneInverses[b])
      .multiply(mesh.bindMatrix)
  const src = a.position.array,
    indices = a.skinIndex.array,
    weights = a.skinWeight.array
  for (let i = 0, k = 0; i < src.length; i += 3, k += 4) {
    const x = src[i],
      y = src[i + 1],
      z = src[i + 2]
    let u = 0,
      v = 0,
      w = 0
    for (let j = k; j < k + 4; j++) {
      const f = weights[j]
      if (!f) continue
      const m = palette[indices[j]].elements
      u += f * (m[0] * x + m[4] * y + m[8] * z + m[12])
      v += f * (m[1] * x + m[5] * y + m[9] * z + m[13])
      w += f * (m[2] * x + m[6] * y + m[10] * z + m[14])
    }
    out[i] = u
    out[i + 1] = v
    out[i + 2] = w
  }
  return out
}
