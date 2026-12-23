import { skinPositions } from './skin.js'
import * as T from '../../vendor/three/three.js'
export function software(c) {
  const q = c.getContext('2d', { willReadFrequently: true, alpha: false }),
    img = new Image(),
    cache = new Map(),
    frustum = new T.Frustum(),
    m = new T.Matrix4(),
    vp = new T.Matrix4(),
    normal = new T.Matrix3(),
    light = new T.Vector3(0.4, 0.52, -0.77),
    n = new T.Vector3(),
    color = new T.Color()
  img.src = 'assets/environment/saigon.png'
  let w,
    h,
    zbuf,
    frame,
    pixels,
    stamp = '',
    staticDepth,
    staticColor
  let dynamic = false,
    low = false,
    lastMotion = 0,
    viewX,
    viewY
  const fixed = [],
    moving = []
  function tri(a, b, d, col, tex, tint = 1, alpha = 1) {
    let x = a[0],
      y = a[1],
      e = b[0] - x,
      f = b[1] - y,
      g = d[0] - x,
      k = d[1] - y,
      area = e * k - f * g
    if (area >= -0.02) return
    let left = Math.max(0, Math.ceil(Math.min(x, b[0], d[0]))),
      right = Math.min(w - 1, Math.floor(Math.max(x, b[0], d[0]))),
      top = Math.max(0, Math.ceil(Math.min(y, b[1], d[1]))),
      bottom = Math.min(h - 1, Math.floor(Math.max(y, b[1], d[1])))
    if (right < left || bottom < top) return
    const wide =
      (right - left) * (bottom - top) > 450 &&
      (right - left) * (bottom - top) > -area * 1.65
    let A = k / area,
      B = -g / area,
      D = -f / area,
      F = e / area
    for (let j = top; j <= bottom; j++) {
      // Trim long thin triangles to the covered segment of each scanline.
      let lo = left,
        hi = right
      if (wide) {
        const dy = j - y
        const p = f ? x + (dy * e) / f : x
        const r = k ? x + (dy * g) / k : x
        const s = k !== f ? b[0] + ((dy - f) * (g - e)) / (k - f) : b[0]
        const ab = dy * (dy - f) <= 0 && f !== 0,
          ac = dy * (dy - k) <= 0 && k !== 0
        const first = ab ? p : s,
          second = ac ? r : s
        lo = Math.max(left, Math.floor(Math.min(first, second)))
        hi = Math.min(right, Math.ceil(Math.max(first, second)))
      }
      let u = A * (lo - x) + B * (j - y),
        v = D * (lo - x) + F * (j - y)
      for (let i = lo, idx = j * w + i; i <= hi; i++, idx++, u += A, v += D) {
        if (u < 0 || v < 0 || u + v > 1) continue
        let s = 1 - u - v,
          depth = a[2] * s + b[2] * u + d[2] * v
        if (depth <= zbuf[idx]) continue
        // Blend the non-depth-writing slash over the rooftop on CPU as well.
        if (alpha < 1) {
          const dst = pixels[idx],
            inv = 1 - alpha
          pixels[idx] =
            0xff000000 |
            (((col & 255) * alpha + (dst & 255) * inv) | 0) |
            ((((col >> 8) & 255) * alpha + ((dst >> 8) & 255) * inv) << 8) |
            ((((col >> 16) & 255) * alpha + ((dst >> 16) & 255) * inv) << 16)
          continue
        }
        zbuf[idx] = depth
        if (tex) {
          let xx = (a[3] * s + b[3] * u + d[3] * v) / depth,
            yy = (a[4] * s + b[4] * u + d[4] * v) / depth
          let sample = tex[((yy | 0) & 1023) * 1024 + ((xx | 0) & 1023)]
          pixels[idx] =
            tint === 1
              ? sample
              : 0xff000000 |
                (Math.min(255, ((sample >> 16) & 255) * tint) << 16) |
                (Math.min(255, ((sample >> 8) & 255) * tint) << 8) |
                Math.min(255, (sample & 255) * tint)
        } else pixels[idx] = col
      }
    }
  }
  return {
    setPixelRatio() {},
    setSize(x, y) {
      viewX = x
      viewY = y
      let scale = Math.min(1, Math.sqrt((low ? 185000 : 580000) / x / y))
      c.style.width = x + 'px'
      c.style.height = y + 'px'
      w = c.width = Math.round(x * scale)
      h = c.height = Math.round(y * scale)
      zbuf = new Float32Array(w * h)
      staticDepth = new Float32Array(w * h)
      staticColor = new Uint32Array(w * h)
      stamp = ''
    },
    render(scene, cam, overlay) {
      cam.updateMatrixWorld()
      scene.updateMatrixWorld()
      vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)
      const key = [
        ...vp.elements.map((v) => Math.round(v * 10000)),
        img.naturalWidth,
        scene.userData.unlocked,
      ].join(',')
      frustum.setFromProjectionMatrix(vp)
      const now = performance.now()
      if (stamp && key !== stamp) lastMotion = now
      const motion = lastMotion > 0 && now - lastMotion < 350
      if (motion !== low) {
        low = motion
        this.setSize(viewX, viewY)
      }
      const refresh = key !== stamp
      if (refresh) {
        stamp = key
        let angle = Math.atan2(
            Math.sin(cam.rotation.y),
            Math.cos(cam.rotation.y),
          ),
          f = h * 0.982
        q.fillStyle = '#162f38'
        q.fillRect(0, 0, w, h)
        if (img.naturalWidth) {
          let center = h * 0.5 + f * Math.tan(cam.rotation.x),
            sx = w / 2 + angle * f
          q.drawImage(
            img,
            sx - f * 1.25,
            center - f * 0.582,
            f * 2.5,
            f * 1.022,
          )
          for (let i of [-1, 1]) {
            q.save()
            q.translate(sx + i * f * 1.25, center - f * 0.582)
            q.scale(i, 1)
            q.drawImage(
              img,
              0,
              0,
              img.width * 0.29,
              img.height,
              0,
              0,
              f * 2.1,
              f * 1.022,
            )
            q.restore()
          }
          q.fillStyle =
            'rgba(12,32,40,' + Math.min(0.55, Math.abs(angle) * 0.25) + ')'
          q.fillRect(0, 0, w, h)
        }
        frame = q.getImageData(0, 0, w, h)
        pixels = new Uint32Array(frame.data.buffer)
        zbuf.fill(0)
      } else {
        pixels.set(staticColor)
        zbuf.set(staticDepth)
      }
      fixed.length = moving.length = 0
      for (const root of scene.children) {
        dynamic = !root.userData.fixed
        if (!dynamic && !refresh) continue
        root.traverseVisible((o) => {
          if (o.isMesh) (dynamic ? moving : fixed).push(o)
        })
      }
      const draw = (o) => {
        if (
          !o.isMesh ||
          (o.frustumCulled && !frustum.intersectsObject(o)) ||
          o.material.isShaderMaterial ||
          o.material.map?.image?.width === 128
        )
          return
        let geo = o.geometry,
          mat = o.material,
          tex
        let panel = mat.userData.panel
        const image = mat.map?.image
        if (
          image?.width &&
          (image.getContext ||
            image.complete ||
            (typeof ImageBitmap !== 'undefined' &&
              image instanceof ImageBitmap))
        ) {
          if (!cache.has(mat.map)) {
            const surface = document.createElement('canvas')
            surface.width = surface.height = 1024
            const ctx = surface.getContext('2d')
            ctx.drawImage(image, 0, 0, 1024, 1024)
            cache.set(
              mat.map,
              new Uint32Array(ctx.getImageData(0, 0, 1024, 1024).data.buffer),
            )
          }
          tex = cache.get(mat.map)
        }
        m.multiplyMatrices(vp, o.matrixWorld)
        let M = m.elements
        if (!tex && M[15] < -0.01) return
        let pos = o.isSkinnedMesh
            ? skinPositions(o)
            : geo.attributes.position.array,
          uv = geo.attributes.uv?.array,
          ix = geo.index?.array,
          vs = cache.get(geo)
        if (!vs) {
          vs = Array.from({ length: pos.length / 3 }, () => new Float32Array(5))
          cache.set(geo, vs)
        }
        let out = 15
        for (let i = 0, j = 0; i < pos.length; i += 3, j++) {
          let x = pos[i],
            y = pos[i + 1],
            z = pos[i + 2],
            v = vs[j],
            l = M[3] * x + M[7] * y + M[11] * z + M[15]
          v[2] = 1 / l
          v[0] = (1 + (M[0] * x + M[4] * y + M[8] * z + M[12]) / l) * w * 0.5
          v[1] = (1 - (M[1] * x + M[5] * y + M[9] * z + M[13]) / l) * h * 0.5
          if (tex) {
            v[3] =
              (panel != null
                ? (panel % 2) * 512 + 18 + uv[j * 2] * 476
                : uv[j * 2] * 1024 * mat.map.repeat.x) / l
            v[4] =
              (panel != null
                ? (panel < 2 ? 0 : 512) + 18 + (1 - uv[j * 2 + 1]) * 476
                : (mat.map.flipY ? 1 - uv[j * 2 + 1] : uv[j * 2 + 1]) *
                  1023.9 *
                  mat.map.repeat.y) / l
          }
          out &=
            (v[0] < 0 ? 1 : v[0] > w ? 2 : 0) |
            (v[1] < 0 ? 4 : v[1] > h ? 8 : 0)
        }
        if (out && M[15] > 5) return
        normal.getNormalMatrix(o.matrixWorld)
        let count = ix ? ix.length : vs.length
        for (let i = 0; i < count; i += 3) {
          let ai = ix ? ix[i] : i,
            bi = ix ? ix[i + 1] : i + 1,
            di = ix ? ix[i + 2] : i + 2,
            a = vs[ai],
            b = vs[bi],
            d = vs[di]
          if (a[2] <= 0 || b[2] <= 0 || d[2] <= 0) {
            if (!tex && !((a[2] > 0 || b[2] > 0 || d[2] > 0) && M[15] > 1))
              continue
            let pts = []
            for (let [p, t] of [
              [a, b],
              [b, d],
              [d, a],
            ]) {
              let l = 1 / p[2],
                j = 1 / t[2]
              if (l >= 0.1) pts.push(p)
              if (l >= 0.1 != j >= 0.1) {
                let s = (0.1 - l) / (j - l),
                  v = [0, 0, 10, 0, 0]
                for (let k of [0, 1, 3, 4]) {
                  let off = k === 0 ? w * 0.5 : k === 1 ? h * 0.5 : 0
                  v[k] =
                    off +
                    ((p[k] - off) * l * (1 - s) + (t[k] - off) * j * s) * 10
                }
                pts.push(v)
              }
            }
            for (let j = 2; j < pts.length; j++)
              tri(pts[0], pts[j - 1], pts[j], 0xff302822, tex)
            continue
          }
          if ((b[0] - a[0]) * (d[1] - a[1]) > (b[1] - a[1]) * (d[0] - a[0])) {
            if (mat.side !== T.DoubleSide) continue
            let tmp = b
            b = d
            d = tmp
          }
          if (tex && panel == null) {
            tri(a, b, d, 0, tex)
            continue
          }
          n.fromBufferAttribute(geo.attributes.normal, ai).applyNormalMatrix(
            normal,
          )
          let lum = mat.isMeshBasicMaterial
            ? 1
            : 0.47 + 0.22 * n.y + 1.6 * Math.max(0, n.dot(light))
          if (tex) {
            tri(a, b, d, 0, tex, Math.sqrt(lum * mat.color.r))
            continue
          }
          color.copy(mat.color).multiplyScalar(lum).convertLinearToSRGB()
          let col =
            0xff000000 |
            (Math.min(255, color.b * 255) << 16) |
            (Math.min(255, color.g * 255) << 8) |
            Math.min(255, color.r * 255)
          tri(
            a,
            b,
            d,
            col,
            tex,
            panel == null ? 1 : Math.sqrt(lum * mat.color.r),
            mat.transparent && !mat.depthWrite && !tex ? mat.opacity : 1,
          )
        }
      }
      if (refresh) {
        for (const o of fixed) draw(o)
        staticDepth.set(zbuf)
        staticColor.set(pixels)
      }
      for (const o of moving) draw(o)
      if (overlay) {
        zbuf.fill(0)
        overlay.scene.updateMatrixWorld()
        vp.copy(overlay.camera.projectionMatrix)
        frustum.setFromProjectionMatrix(vp)
        overlay.scene.traverseVisible(draw)
      }
      q.putImageData(frame, 0, 0)
    },
  }
}
