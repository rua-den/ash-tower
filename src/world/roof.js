import * as T from '../../vendor/three/three.js'
import { sin, cos, hypot, r, V, clamp } from '../core/math.js'
import { g, mesh, B, Y, gold, iron, black, tex } from '../core/geometry.js'
export function buildRoof(S) {
  S.background = new T.Color(0x29434c)
  const sky = new T.Mesh(
    new T.SphereGeometry(130, 48, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: {
        tex: {
          value: new T.TextureLoader().load('assets/environment/saigon.png'),
        },
      },
      vertexShader:
        'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 v;uniform sampler2D tex;void main(){
vec3 d=normalize(v);float a=atan(d.x,-d.z),b=abs(a),h=d.y/length(d.xz);
float u=b<.88?.5+.4*tan(a):.5+sign(a)*(.484-.25*sin((b-.88)*3.2)*sin((b-.88)*3.2));
float y=.44+.96*h/max(.86,cos(a));
vec3 c=texture2D(tex,vec2(u,clamp(y,.004,.996))).rgb;
c=mix(c,vec3(.035,.114,.15),smoothstep(.72,1.08,b)*.46+smoothstep(2.85,3.15,b)*.54);
c=mix(c,vec3(.055,.112,.14),smoothstep(.97,1.25,y)+(1.-smoothstep(-.19,.01,y)));gl_FragColor=vec4(c,1.);}`,
    }),
  )
  sky.renderOrder = -5
  S.add(sky)
  S.add(new T.HemisphereLight(0xfff1dd, 0x869ab1, 1.55))
  let sun = new T.DirectionalLight(0xffcc85, 3.3)
  sun.position.set(5, 6, -10)
  S.add(sun)
  S.fog = new T.FogExp2(0x59727a, 0.018)
  let cement = tex(1024, (q, n) => {
    q.fillStyle = '#4a5254'
    q.fillRect(0, 0, n, n)
    for (let j = 0; j < 85000; j++) {
      q.fillStyle = r() > 0.48 ? '#14161820' : '#c7c0ac18'
      let a = r() ** 9 * 16 + 1
      q.fillRect(r() * n, r() * n, a, a * 0.46)
    }
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++) {
        q.strokeStyle = '#222927'
        q.lineWidth = 2
        q.strokeRect(256 * i, 256 * j, 256, 256)
        q.strokeStyle = '#999991'
        q.lineWidth = 1
        q.strokeRect(256 * i + 3, 256 * j + 3, 253, 253)
      }
    for (let i = 0; i < 44; i++) {
      let x = r() * n,
        y = r() * n
      q.strokeStyle = '#171f2177'
      q.beginPath()
      q.moveTo(x, y)
      for (let k = 0; k < 10; k++)
        q.lineTo((x += r() * 15), (y += r() * 23 - 12))
      q.stroke()
    }
  })
  cement.wrapS = cement.wrapT = T.RepeatWrapping
  cement.repeat.set(4, 4)
  cement.anisotropy = 8
  const roof = new T.MeshStandardMaterial({ map: cement, roughness: 0.74 })
  B(S, roof, 0, -0.25, 0, 24, 0.5, 24)
  for (let i of [-1, 1]) {
    if (i < 0) B(S, roof, 0, 0.13, -12, 24, 0.26, 0.26)
    else for (let s of [-1, 1]) B(S, roof, s * 6.9, 0.13, 12, 10.2, 0.26, 0.26)
    B(S, roof, i * 12, 0.13, 0, 0.26, 0.26, 24)
    for (let j = -11; j <= 11; j += 2) {
      B(S, 0xb88949, j, 0.004, 11.43 * i, 1.35, 0.008, 0.074)
      B(S, 0xb88949, 11.43 * i, 0.004, j, 0.074, 0.008, 1.35)
    }
    let tower = g(S, i * 11, 0, i * 10)
    tower.name = 'tank'
    for (let k of [-1, 1])
      for (let j of [-1, 1])
        B(tower, iron, k * 0.74, 0.7, j * 0.74, 0.09, 1.4, 0.09)
    Y(tower, 0x697879, 0, 2.45, 0, 2.08, 2.55, 2.08)
    for (let k = 0; k < 8; k++)
      Y(tower, iron, 0, 1.23 + k * 0.35, 0, 2.14, 0.048, 2.14)
    Y(tower, iron, 0, 3.8, 0, 0.68, 0.16, 0.68)
    let pole = g(S, i * 7.4, 0, -11.78)
    Y(pole, iron, 0, 2, 0, 0.053, 4, 0.053)
    for (let j = 0; j < 5; j++)
      B(
        pole,
        iron,
        0.1,
        3.1 + j * 0.2,
        0,
        1.45 - j * 0.17,
        0.029,
        0.04,
      ).rotation.z = 0.14
    for (let j = 0; j < 3; j++) {
      let curve = new T.QuadraticBezierCurve3(
        new V(i * 7.4, 2.9 + j * 0.13, -11.78),
        new V(i * 12, 0.3, -11.8 - j * 0.3),
        new V(i * 16, 4, -10),
      )
      mesh(S, new T.TubeGeometry(curve, 16, 0.016, 4), black, 0, 0, 0)
    }
  }
  for (let i = 0; i < 65; i++) {
    let a = r() * 6.28,
      d = 19 + r() * 24,
      h = -3 - r() * 9 + (cos(a) < 0.6 ? r() * 15 : 0),
      b = g(S, sin(a) * d, h, -cos(a) * d)
    if (b.position.z > 11 && Math.abs(b.position.x) < 10) continue
    B(b, 0x27393f, 0, -10, 0, 4, 20, 4)
    B(b, iron, 0, 0, 0, 4.3, 0.2, 4.3)
    for (let j = 0; j < 6; j++)
      B(b, j % 4 ? black : gold, 0, -1 - j * 2, 0, 4.04, 0.42, 4.04)
  }
  return sky
}
export function bounds(a) {
  let p = a.p
  p.x = clamp(p.x, -11.41, 11.41)
  p.z = clamp(p.z, -11.41, 11.41)
  for (let s of [-1, 1]) {
    let x = p.x - 11 * s,
      z = p.z - 10 * s,
      l = hypot(x, z)
    if (l < 1.48) {
      if (l === 0) {
        p.x -= s * 1.48
        continue
      }
      p.x = 11 * s + (x / l) * 1.48
      p.z = 10 * s + (z / l) * 1.48
    }
  }
}
