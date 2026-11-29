// J.A.R.V.I.S. en hologramme, version haute qualité.
// Les traits sont dessinés dans une image à part, puis floutés en plusieurs passes pour une vraie lueur
// d'hologramme, et posés sur le fond. La sphère : 20 anneaux et arcs qui tournent chacun sur son axe
// (avant, arrière, côtés), deux bandes d'arcs épais en segments, des rayons, des repères ronds,
// des particules qui s'échappent et une onde à chaque clic. energy : 0 au repos, 1 quand je travaille.
import { buffer, clamp, cos, exp, fract, length, max, min, sqrt, mix, picture, pointers, scene, shader, shapes, sin, size, smoothstep, still, table, time, values, vec2, vec3, vec4 } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'

const v = values({ energy: [0, 1] })

// rayon, bascule avant/arrière, bascule de côté, vitesse
const RINGS = table([
  [1.0, 0.25, 0.0, 0.16], [0.98, 1.15, 0.6, -0.12], [0.95, 0.55, 1.4, 0.2], [0.93, 1.5, 2.2, -0.18],
  [0.9, 0.9, 2.9, 0.14], [0.87, 0.05, 1.0, -0.22], [0.84, 1.3, 0.2, 0.26], [0.8, 0.7, 2.5, -0.2],
  [0.76, 1.0, 1.7, 0.3], [0.72, 0.35, 0.4, -0.34], [0.68, 1.4, 2.0, 0.38], [0.63, 0.6, 1.2, -0.42],
  [0.58, 1.2, 2.7, 0.46], [0.52, 0.2, 0.9, -0.5], [0.46, 0.95, 1.9, 0.55], [0.4, 1.45, 0.3, -0.6],
  [0.33, 0.45, 2.4, 0.7], [0.26, 1.05, 1.1, -0.8], [0.19, 0.7, 2.0, 0.95], [0.12, 0.3, 0.6, -1.1],
] as const)
// motif des pointillés et couleur (0 bleu, 1 ambre) de chaque anneau
const LOOKS = table([
  [7, 0], [5, 0], [11, 1], [3, 0], [9, 0], [4, 1], [13, 0], [6, 0], [8, 0], [5, 1],
  [3, 0], [4, 0], [9, 1], [6, 0], [5, 0], [7, 0], [4, 1], [3, 0], [5, 0], [4, 0],
] as const)

const SEG = 160
const BAND = 48

// même place que la sphère du dessin (cadre 1600 x 1000 qui remplit l'écran, sphère en 800, 400, rayon 300)
function zoom(): number {
  return max(size.x / 1600, size.y / 1000)
}
function center(): vec2 {
  return vec2(size.x * 0.5, size.y * 0.5 - 100 * zoom())
}
function radius(): number {
  return 300 * zoom()
}
function toScreen(pt: vec3): vec4 {
  const c = center()
  const R = radius()
  return vec4((c.x + pt.x * R) / size.x * 2 - 1, 1 - (c.y - pt.y * R) / size.y * 2, 0, 1)
}
function spin(p: vec3, a: number, b: number, g: number): vec3 {
  const y1 = p.y * cos(a) - p.z * sin(a)
  const z1 = p.y * sin(a) + p.z * cos(a)
  const x2 = p.x * cos(b) + z1 * sin(b)
  const z2 = -p.x * sin(b) + z1 * cos(b)
  return vec3(x2 * cos(g) - y1 * sin(g), x2 * sin(g) + y1 * cos(g), z2)
}
function clock(): number {
  return time * (1 - still) * (0.55 + v.energy * 1.5)
}

// l'image des traits, effacée à chaque image par la première passe
const lines: Buffer = buffer({ scale: 1 })

export default shader({
  fps: 30,
  passes: [
    lines,
    // 1. les anneaux et arcs en pointillés
    shapes(
      { count: SEG * 2, instances: 20, cover: 1, draw: 'lines', blend: 'add', into: lines, clear: true },
      (vertex, instance) => {
        const ring = RINGS.at(instance)
        const look = LOOKS.at(instance)
        const t = clock()
        const seg = vertex >> 1
        const k = seg + (vertex & 1)
        const th = k / SEG * 6.2832
        const pt = spin(vec3(cos(th) * ring.x, sin(th) * ring.x, 0), ring.y + t * ring.w, ring.z + t * ring.w * 0.7, t * 0.04)
        const big = instance < 8
        const gap = fract(seg / look.x) > (big ? 0.86 : 0.7) || fract(seg / (look.x * 11)) > (big ? 0.94 : 0.84)
        return { at: toScreen(pt), a: vec4(clamp(pt.z * 0.5 + 0.5, 0, 1), look.y, 0, 0), hide: gap }
      },
      spot => {
        const al = (0.16 + spot.a.x * 0.74) * (0.75 + v.energy * 0.45)
        return vec4(vec3(mix(vec3(0.28, 0.86, 1.0), vec3(1.0, 0.62, 0.22), spot.a.y)) * al, al)
      },
    ),
    // 2. un globe en fil de fer (méridiens et parallèles) qui tourne lentement, penché
    shapes(
      { count: 96 * 2, instances: 15, cover: 1, draw: 'lines', blend: 'add', into: lines },
      (vertex, instance) => {
        const t = clock()
        const seg = vertex >> 1
        const th = (seg + (vertex & 1)) / 96 * 6.2832
        const mer = instance < 9
        const lon = instance / 9 * 3.1416
        const h = (instance - 9 - 2.5) / 3.2
        const rr = sqrt(max(0, 1 - h * h))
        const q = mer ? vec3(cos(th) * cos(lon), sin(th), cos(th) * sin(lon)) : vec3(cos(th) * rr, h, sin(th) * rr)
        const pt = spin(vec3(q * 0.6), 0.35, t * 0.25, 0.2)
        return { at: toScreen(pt), a: vec4(clamp(pt.z / 0.6 * 0.5 + 0.5, 0, 1), 0, 0, 0), hide: fract(seg / 4) > 0.75 }
      },
      spot => {
        const al = (0.05 + spot.a.x * 0.4) * (0.7 + v.energy * 0.5)
        return vec4(vec3(0.45, 0.9, 1.0) * al, al)
      },
    ),
    // 3. deux bandes d'arcs épais en segments, comme des compteurs
    shapes(
      { count: 6, instances: BAND * 2, cover: 1, draw: 'triangles', blend: 'add', into: lines },
      (vertex, instance) => {
        const t = clock()
        const which = instance >= BAND ? 1 : 0
        const i = instance - which * BAND
        const on = fract(i * 0.37 + which * 0.21) > 0.3
        const a0 = i / BAND * 6.2832
        const a1 = a0 + 6.2832 / BAND * 0.72
        // deux triangles : (a0,in) (a1,in) (a1,out) / (a0,in) (a1,out) (a0,out)
        const useA1 = vertex === 1 || vertex === 2 || vertex === 4
        const outer = vertex === 2 || vertex === 4 || vertex === 5
        const th = useA1 ? a1 : a0
        const r = (which === 0 ? 1.08 : 0.79) + (outer ? 0.035 : 0)
        const pt = spin(vec3(cos(th) * r, sin(th) * r, 0), which === 0 ? 1.35 + t * 0.12 : 0.4 - t * 0.17, which === 0 ? 0.3 : 2.1 + t * 0.1, 0)
        return { at: toScreen(pt), a: vec4(clamp(pt.z * 0.5 + 0.5, 0, 1), which, 0, 0), hide: !on }
      },
      spot => {
        const al = (0.1 + spot.a.x * 0.55) * (0.7 + v.energy * 0.5)
        return vec4(vec3(mix(vec3(0.3, 0.88, 1.0), vec3(1.0, 0.66, 0.25), spot.a.y)) * al, al)
      },
    ),
    // 4. rayons en tirets depuis le centre
    shapes(
      { count: 2, instances: 64, cover: 1, draw: 'lines', blend: 'add', into: lines },
      (vertex, instance) => {
        const t = clock() * 0.7
        const u = fract(instance * 0.61803)
        const w = fract(instance * 0.41421)
        const dir = spin(vec3(cos(u * 6.2832) * sin(w * 3.1416), sin(u * 6.2832) * sin(w * 3.1416), cos(w * 3.1416)), t * 0.2, t * 0.13, 0)
        const r0 = 0.3 + fract(instance * 0.271) * 0.5
        const len = 0.05 + fract(instance * 0.377) * (0.14 + v.energy * 0.22)
        const r = vertex === 0 ? r0 : r0 + len
        return { at: toScreen(vec3(dir * r)), a: vec4(clamp(dir.z * 0.5 + 0.5, 0, 1), 0, 0, 0) }
      },
      spot => {
        const al = (0.06 + spot.a.x * 0.3) * (0.6 + v.energy * 0.7)
        return vec4(vec3(0.35, 1.0, 0.85) * al, al)
      },
    ),
    // 5. repères ronds, particules qui s'échappent
    shapes(
      { count: 1, instances: 220, cover: 1, draw: 'points', blend: 'add', into: lines },
      (vertex, instance) => {
        const t = clock() * 0.8
        const u = fract(instance * 0.7548776)
        const w = fract(instance * 0.5698403)
        const dir = spin(vec3(cos(u * 6.2832) * sin(w * 3.1416), sin(u * 6.2832) * sin(w * 3.1416), cos(w * 3.1416)), t * 0.15, t * 0.1, 0)
        const mark = instance < 34 ? 1 : 0
        const out = fract(t * 0.1 + fract(instance * 0.913))
        const r = mark > 0.5 ? 1.0 + fract(instance * 0.31) * 0.16 : 1.0 + out * 0.9
        const life = mark > 0.5 ? 1 : (1 - out) * (1 - out)
        return { at: toScreen(vec3(dir * r)), size: mark > 0.5 ? 14 : 3, a: vec4(clamp(dir.z * 0.5 + 0.5, 0, 1), life, mark, 0) }
      },
      spot => {
        const q = length(vec2(spot.coord - 0.5)) * 2
        const ring = smoothstep(0.6, 0.74, q) * smoothstep(1.0, 0.86, q) + smoothstep(0.3, 0.1, q) * 0.6
        const dot = smoothstep(1.0, 0.0, q)
        const al = mix(dot, ring, spot.a.z) * (0.2 + spot.a.x * 0.7) * spot.a.y
        return vec4(vec3(mix(vec3(0.45, 1.0, 0.92), vec3(0.35, 0.85, 1.0), spot.a.z)) * al, al)
      },
    ),
    // 6. on pose tout sur le fond, avec une lueur douce (flou sur deux rayons), le cœur, et une onde au clic
    picture(p => {
      const bg = scene.sample(p.uv)
      const sharp = lines.sample(p.uv)
      const o = vec2(2.5 / size.x, 2.5 / size.y)
      const g1 = vec4(vec4(lines.sample(vec2(p.uv + vec2(o.x, 0))) + lines.sample(vec2(p.uv - vec2(o.x, 0))) + lines.sample(vec2(p.uv + vec2(0, o.y))) + lines.sample(vec2(p.uv - vec2(0, o.y)))) * 0.25)
      const o2 = vec2(o * 3)
      const g2 = vec4(vec4(lines.sample(vec2(p.uv + o2)) + lines.sample(vec2(p.uv - o2)) + lines.sample(vec2(p.uv + vec2(o2.x, -o2.y))) + lines.sample(vec2(p.uv - vec2(o2.x, -o2.y)))) * 0.25)
      const d = length(vec2((p.point - center()) / radius()))
      const e = v.energy
      const core = exp(-d * d * 22) * (0.65 + e * 0.35) + exp(-d * 2.6) * (0.08 + e * 0.1)
      let wave = 0
      for (const ptr of pointers) {
        const a = ptr.age
        const x = (d - (1.05 + a * 1.2)) * 9
        wave = wave + ptr.down * (1 - smoothstep(0.6, 0.95, a)) * exp(-x * x) * (1 - a)
      }
      const glow = vec3(sharp.rgb * 1.15 + g1.rgb * 0.9 + g2.rgb * 0.8)
      // coque de verre : un liseré lumineux au bord, un reflet en haut à gauche, de fines lignes de balayage
      const inS = smoothstep(0.64, 0.6, d)
      const z = sqrt(max(0, 1 - (d / 0.62) * (d / 0.62)))
      const rim = (1 - z) * (1 - z) * (1 - z) * inS
      const q = vec2((p.point - center()) / radius())
      const hi = exp(-length(vec2(q - vec2(-0.22, -0.24))) * 9) * inS
      const scan = (sin(p.point.y * 1.6 - time * (1 - still) * 3) * 0.5 + 0.5) * inS * 0.035
      const shell = vec3(vec3(0.35, 0.85, 1.0) * (rim * (0.55 + e * 0.4) + scan) + vec3(0.8, 0.95, 1.0) * hi * 0.35)
      const col = vec3(bg.rgb + glow + shell + vec3(0.3, 0.82, 1.0) * (core + wave * 0.5))
      return vec4(min(col, vec3(1)), 1)
    }),
  ],
})
