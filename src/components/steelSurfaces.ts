/**
 * Atmosphere and ground surfaces for the steel corridor scene: the procedural
 * sky (also used to light the PMREM environment), one additive haze pass for
 * floodlight shafts, beacon halos and horizon mist, and the canvas-generated
 * PBR textures for the port roadway, apron slabs, stencils and drain grates.
 *
 * All textures are generated at load from seeded noise, so the scene ships no
 * image assets and looks the same on every visit.
 */
import * as THREE from 'three'

/** Deterministic PRNG so procedural detail is identical on every load. */
export function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// ─── Sky ─────────────────────────────────────────────────────────────────────

export const SKY_ZENITH = 0x0d0f13
export const SKY_HORIZON = 0x1c2633
export const SKY_SODIUM = 0x2b241e

const SKY_GLSL = /* glsl */ `
  uniform vec3 uZenith;
  uniform vec3 uHorizon;
  uniform vec3 uScatter;
  uniform vec3 uSodium;
  uniform vec3 uFog;
  uniform float uTime;
  uniform float uGain;
  uniform float uCloud;

  float rsHash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }
  float rsNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(rsHash(i), rsHash(i + vec2(1.0, 0.0)), u.x), mix(rsHash(i + vec2(0.0, 1.0)), rsHash(i + vec2(1.0, 1.0)), u.x), u.y);
  }
  float rsFbm(vec2 p) {
    float s = 0.0;
    float a = 0.5;
    mat2 r = mat2(1.6, 1.2, -1.2, 1.6);
    for (int i = 0; i < 5; i++) {
      s += a * rsNoise(p);
      p = r * p;
      a *= 0.5;
    }
    return s;
  }

  vec3 rsSky(vec3 d) {
    float h = d.y;
    float hp = max(h, 0.0);
    // The port side of the sky (ahead, -z) carries more scattered light
    float ahead = 0.35 + 0.65 * pow(max(-d.z, 0.0), 1.5);
    vec3 col = mix(uHorizon, uZenith, smoothstep(0.0, 0.62, pow(hp, 0.75)));
    col += uScatter * exp(-abs(h - 0.1) * 8.0) * 0.05 * ahead;
    // Low haze so distant cranes and columns still read as silhouettes
    col += uHorizon * exp(-hp * 9.0) * 0.9 * ahead;
    // Sodium-vapour glow hugging the skyline
    col += uSodium * exp(-hp * 16.0) * (0.5 + 1.1 * ahead);

    if (uCloud > 0.0) {
      // Project onto a high cloud deck; drift slowly
      vec2 uv = d.xz / (hp + 0.085) * 0.75;
      vec2 drift = vec2(uTime * 0.004, -uTime * 0.0016);
      float base = rsFbm(uv * 1.1 + drift);
      float detail = rsFbm(uv * 3.3 + base * 1.7 - drift * 2.2);
      float dens = smoothstep(0.38, 0.8, base * 0.72 + detail * 0.42);
      float band = smoothstep(0.02, 0.14, hp) * (1.0 - smoothstep(0.5, 0.92, hp));
      // Undersides catch the port floodlights: warm low in the sky, cooler and darker overhead
      vec3 under = mix(uSodium * 2.4 + uHorizon * 0.6, uHorizon * 0.9 + uScatter * 0.04, smoothstep(0.04, 0.45, hp));
      vec3 cloud = mix(uZenith * 1.1, under, 0.45 + 0.55 * (1.0 - detail));
      col = mix(col, cloud, dens * band * uCloud);
      col += under * 0.25 * smoothstep(0.35, 0.5, dens) * (1.0 - smoothstep(0.5, 0.8, dens)) * band * uCloud;
    }
    // Below the skyline, settle into the fog colour so there is no seam
    col = mix(uFog, col, smoothstep(-0.03, 0.04, h));
    return col * uGain;
  }
`

export function skyMaterial(opts: { fog: number; scatter: number; gain: number; cloud: number }): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uZenith: { value: new THREE.Color(SKY_ZENITH) },
      uHorizon: { value: new THREE.Color(SKY_HORIZON) },
      uScatter: { value: new THREE.Color(opts.scatter) },
      uSodium: { value: new THREE.Color(SKY_SODIUM) },
      uFog: { value: new THREE.Color(opts.fog) },
      uTime: { value: 0 },
      uGain: { value: opts.gain },
      uCloud: { value: opts.cloud },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      ${SKY_GLSL}
      varying vec3 vDir;
      void main() {
        gl_FragColor = vec4(rsSky(normalize(vDir)), 1.0);
        #include <colorspace_fragment>
      }
    `,
  })
}

// ─── Haze: floodlight shafts, beacon halos, ground light pools, horizon mist ─

export const HAZE_ORB = 0
export const HAZE_POOL = 1
export const HAZE_SHAFT = 2
export const HAZE_BAND = 3
export const HAZE_HALO = 4

interface HazeItem {
  pos: THREE.Vector3
  sx: number
  sy: number
  color: THREE.Color
  kind: number
}

/** Collects soft additive sprites; build() returns them as one instanced draw. */
export class Haze {
  private readonly items: HazeItem[] = []
  add(kind: number, pos: THREE.Vector3, sx: number, sy: number, color: number, intensity: number) {
    this.items.push({ kind, pos, sx, sy, color: new THREE.Color(color).multiplyScalar(intensity) })
  }
  build(fogDensity: number): THREE.InstancedMesh {
    const n = this.items.length
    const geo = new THREE.PlaneGeometry(1, 1)
    const colors = new Float32Array(n * 3)
    const kinds = new Float32Array(n)
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
      uniforms: { uFogDensity: { value: fogDensity }, uPulse: { value: 1 } },
      vertexShader: /* glsl */ `
        attribute vec3 aColor;
        attribute float aKind;
        uniform float uFogDensity;
        varying vec2 vUv;
        varying vec3 vColor;
        varying float vKind;
        varying float vFog;
        void main() {
          vUv = uv;
          vColor = aColor;
          vKind = aKind;
          vec3 world;
          if (abs(aKind - 1.0) < 0.5) {
            // Ground pools lie flat: use the full instance transform
            world = (modelMatrix * instanceMatrix * vec4(position, 1.0)).xyz;
          } else {
            // Everything else is a cylindrical billboard turned to face the camera
            vec3 center = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
            float sx = length(instanceMatrix[0].xyz);
            float sy = length(instanceMatrix[1].xyz);
            vec3 toCam = cameraPosition - center;
            toCam.y = 0.0;
            vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), normalize(toCam + vec3(1e-4, 0.0, 0.0))));
            world = center + right * position.x * sx + vec3(0.0, position.y * sy, 0.0);
          }
          vec4 mv = viewMatrix * vec4(world, 1.0);
          float d = -mv.z;
          vFog = exp(-uFogDensity * uFogDensity * d * d);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uPulse;
        varying vec2 vUv;
        varying vec3 vColor;
        varying float vKind;
        varying float vFog;
        void main() {
          vec2 p = vUv * 2.0 - 1.0;
          float r = length(p);
          float edge = 1.0 - smoothstep(0.8, 1.0, r);
          float a;
          if (vKind < 0.5) {
            a = exp(-dot(p, p) * 2.6) * edge;
          } else if (vKind < 1.5) {
            a = exp(-dot(p, p) * 3.2) * edge;
          } else if (vKind < 2.5) {
            // Light shaft from a high floodlight, widening as it falls
            float t = vUv.y;
            float w = mix(1.0, 0.12, t);
            float q = p.x / w;
            a = exp(-q * q * 2.5) * (1.0 - smoothstep(0.8, 1.0, abs(q))) * smoothstep(0.0, 0.5, t) * (1.0 - smoothstep(0.96, 1.0, t)) * (0.3 + 0.7 * t);
          } else if (vKind < 3.5) {
            a = exp(-p.y * p.y * 3.0) * (1.0 - p.x * p.x) * (1.0 - smoothstep(0.7, 1.0, abs(p.y)));
          } else {
            a = exp(-dot(p, p) * 3.5) * edge * uPulse;
          }
          gl_FragColor = vec4(vColor * a * vFog, 1.0);
          #include <colorspace_fragment>
        }
      `,
    })
    const mesh = new THREE.InstancedMesh(geo, mat, Math.max(1, n))
    const m = new THREE.Matrix4()
    const flat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2)
    const none = new THREE.Quaternion()
    this.items.forEach((it, i) => {
      m.compose(it.pos, it.kind === HAZE_POOL ? flat : none, new THREE.Vector3(it.sx, it.sy, 1))
      mesh.setMatrixAt(i, m)
      colors.set([it.color.r, it.color.g, it.color.b], i * 3)
      kinds[i] = it.kind
    })
    geo.setAttribute('aColor', new THREE.InstancedBufferAttribute(colors, 3))
    geo.setAttribute('aKind', new THREE.InstancedBufferAttribute(kinds, 1))
    mesh.count = n
    mesh.instanceMatrix.needsUpdate = true
    mesh.frustumCulled = false // billboards turn in the shader, so CPU bounds would be wrong
    mesh.renderOrder = 2
    return mesh
  }
}

// ─── Procedural texture helpers ──────────────────────────────────────────────

function canvas2d(w: number, h: number) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const ctx = c.getContext('2d')
  if (!ctx) throw new Error('2d context unavailable')
  return { c, ctx }
}

/** Tileable fBm value noise on a size² grid, normalised to [0, 1]. */
function tileNoise(size: number, basePeriod: number, octaves: number, rand: () => number): Float32Array {
  const out = new Float32Array(size * size)
  let amp = 0.5
  let total = 0
  for (let o = 0; o < octaves; o++) {
    const P = basePeriod << o
    const lat = new Float32Array(P * P)
    for (let i = 0; i < lat.length; i++) lat[i] = rand()
    for (let y = 0; y < size; y++) {
      const fy = (y / size) * P
      const iy = Math.floor(fy)
      let ty = fy - iy
      ty = ty * ty * (3 - 2 * ty)
      const y0 = (iy % P) * P
      const y1 = ((iy + 1) % P) * P
      for (let x = 0; x < size; x++) {
        const fx = (x / size) * P
        const ix = Math.floor(fx)
        let tx = fx - ix
        tx = tx * tx * (3 - 2 * tx)
        const x0 = ix % P
        const x1 = (ix + 1) % P
        const a = lat[y0 + x0]
        const b = lat[y0 + x1]
        const c = lat[y1 + x0]
        const d = lat[y1 + x1]
        out[y * size + x] += amp * (a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty)
      }
    }
    total += amp
    amp *= 0.5
  }
  for (let i = 0; i < out.length; i++) out[i] /= total
  return out
}

/** Bilinear, wrapping lookup into a tileNoise field. */
function sampleNoise(n: Float32Array, size: number, u: number, v: number): number {
  const fx = u * size - 0.5
  const fy = v * size - 0.5
  const ix = Math.floor(fx)
  const iy = Math.floor(fy)
  const tx = fx - ix
  const ty = fy - iy
  const x0 = ((ix % size) + size) % size
  const x1 = (x0 + 1) % size
  const y0 = ((iy % size) + size) % size
  const y1 = (y0 + 1) % size
  const a = n[y0 * size + x0]
  const b = n[y0 * size + x1]
  const c = n[y1 * size + x0]
  const d = n[y1 * size + x1]
  return a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty
}

function toTexture(c: HTMLCanvasElement, srgb: boolean, maxAniso: number): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(c)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace
  tex.anisotropy = maxAniso
  tex.generateMipmaps = true
  tex.minFilter = THREE.LinearMipmapLinearFilter
  return tex
}

/** Packed surface map: R = height (bump), G = roughness. Both channels are blended together. */
const packed = (height: number, roughness: number, alpha = 1) =>
  `rgba(${Math.round(height)},${Math.round(roughness * 255)},0,${alpha})`

type Ctx = CanvasRenderingContext2D

/** Wandering hairline crack drawn into both the albedo and the packed map. */
function crack(a: Ctx, p: Ctx, rand: () => number, x: number, y: number, len: number, angle: number, width: number) {
  const pts: [number, number][] = [[x, y]]
  let ang = angle
  for (let i = 0; i < len; i += 6) {
    ang += (rand() - 0.5) * 0.7
    x += Math.cos(ang) * 6
    y += Math.sin(ang) * 6
    pts.push([x, y])
  }
  const stroke = (ctx: Ctx, style: string, w: number) => {
    ctx.strokeStyle = style
    ctx.lineWidth = w
    ctx.lineJoin = 'round'
    ctx.beginPath()
    pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)))
    ctx.stroke()
  }
  stroke(a, 'rgba(8,8,9,0.75)', width)
  stroke(p, packed(40, 0.92, 0.9), width)
  // Short branches
  if (len > 80 && rand() < 0.7) {
    const k = Math.floor(rand() * (pts.length - 1))
    crack(a, p, rand, pts[k][0], pts[k][1], len * 0.3, ang + (rand() < 0.5 ? 1 : -1) * (0.6 + rand() * 0.6), width * 0.7)
  }
}

/** Soft stain: darker albedo, low roughness (oil or standing water sheen). */
function stain(a: Ctx, p: Ctx, x: number, y: number, rx: number, ry: number, dark: number, rough: number, tint = '10,10,12') {
  const draw = (ctx: Ctx, inner: string, outer: string) => {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(1, ry / rx)
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx)
    g.addColorStop(0, inner)
    g.addColorStop(1, outer)
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(0, 0, rx, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }
  draw(a, `rgba(${tint},${dark})`, `rgba(${tint},0)`)
  draw(p, packed(128, rough, 0.85), packed(128, rough, 0))
}

/** Knock random flecks out of a marking layer so thermoplastic looks worn. */
function erode(ctx: Ctx, w: number, h: number, seed: number, count: number) {
  const rand = mulberry32(seed)
  ctx.save()
  ctx.globalCompositeOperation = 'destination-out'
  for (let i = 0; i < count; i++) {
    ctx.fillStyle = `rgba(0,0,0,${0.25 + rand() * 0.75})`
    const r = 0.6 + rand() * 2.6
    ctx.beginPath()
    ctx.arc(rand() * w, rand() * h, r, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

// ─── Roadway ─────────────────────────────────────────────────────────────────

/** Metres covered by one road texture tile: x = -8..8 across, one 12 m bay along. */
export const ROAD_TILE_W = 16
export const ROAD_TILE_L = 12
/** Lane geometry shared with the barrier / grate placement in the scene. */
export const RAIL_X = 3.6
export const EDGE_LINE_X = 6.7
export const BLUE_LINE_X = 6.98
export const GUTTER_X = 7.3

export interface SurfaceMaps {
  map: THREE.CanvasTexture
  packed: THREE.CanvasTexture
}

/**
 * Heavy-duty port road: asphalt lanes with concrete bands around the embedded
 * crane rails, polished wheel paths, sealed and open cracks, oil and water
 * sheen, a sealed expansion joint at each portal and worn thermoplastic lines.
 */
export function roadTextures(maxAniso: number): SurfaceMaps {
  const S = 1024
  const pxX = S / ROAD_TILE_W
  const pxZ = S / ROAD_TILE_L
  const X = (m: number) => (m + ROAD_TILE_W / 2) * pxX
  const rand = mulberry32(0x40ad)
  const N = 256
  const mottle = tileNoise(N, 4, 5, rand)
  const sheen = tileNoise(N, 3, 3, rand)
  const streak = new Float32Array(S)
  for (let x = 0; x < S; x++) streak[x] = rand()

  const { c: ac, ctx: a } = canvas2d(S, S)
  const { c: pc, ctx: p } = canvas2d(S, S)
  const aImg = a.createImageData(S, S)
  const pImg = p.createImageData(S, S)
  const wheels = [-5.75, -1.45, 1.45, 5.75]

  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const i = (y * S + x) * 4
      const m = x / pxX - ROAD_TILE_W / 2
      const u = x / S
      const v = y / S
      const n = sampleNoise(mottle, N, u, v)
      const s = sampleNoise(sheen, N, u, v)
      const grain = rand()
      let base: number
      let rough: number
      let h: number
      let warm = 0
      if (Math.abs(Math.abs(m) - RAIL_X) < 0.55) {
        // Concrete band that carries the embedded crane rail
        base = 64 + n * 24 + (grain - 0.5) * 16
        rough = 0.8 + (grain - 0.5) * 0.08
        h = 128 + (n - 0.5) * 30 + (grain - 0.5) * 34
        warm = 2
      } else {
        base = 30 + n * 20 + (grain - 0.5) * 10
        rough = 0.82 + (n - 0.5) * 0.08
        h = 128 + (n - 0.5) * 36 + (grain - 0.5) * 26
        if (grain > 0.982) {
          // Exposed aggregate
          const lift = 26 + rand() * 34
          base += lift
          h += 40
          rough -= 0.12
        } else if (grain < 0.03) {
          base -= 8
          h -= 30
        }
        // Tyre-polished wheel paths with longitudinal streaking
        let w = 0
        for (const c of wheels) w = Math.max(w, Math.exp(-(((m - c) / 0.34) ** 2)))
        if (w > 0.01) {
          base -= w * (6 + streak[x] * 5)
          rough -= w * (0.2 + streak[x] * 0.1)
          h -= w * 10
        }
      }
      // Damp low spots: broad patches of lower roughness
      if (s < 0.42) rough -= (0.42 - s) * 1.6
      rough = Math.min(0.88, Math.max(0.35, rough))
      aImg.data[i] = base + warm
      aImg.data[i + 1] = base + warm * 0.6
      aImg.data[i + 2] = base + 2
      aImg.data[i + 3] = 255
      pImg.data[i] = Math.max(0, Math.min(255, h))
      pImg.data[i + 1] = rough * 255
      pImg.data[i + 2] = 0
      pImg.data[i + 3] = 255
    }
  }
  a.putImageData(aImg, 0, 0)
  p.putImageData(pImg, 0, 0)

  // Sealant lines either side of the rail bands
  for (const side of [-1, 1]) {
    for (const e of [-0.55, 0.55]) {
      const x = X(side * RAIL_X + e)
      a.fillStyle = 'rgba(9,9,10,0.9)'
      a.fillRect(x - 1.5, 0, 3, S)
      p.fillStyle = packed(60, 0.6)
      p.fillRect(x - 1.5, 0, 3, S)
    }
  }

  // Sealed crack repairs ("tar snakes"): wide, glossy and dark
  for (let k = 0; k < 6; k++) {
    const pts: [number, number][] = []
    let x = X((rand() - 0.5) * 12)
    let y = rand() * S
    let ang = rand() < 0.5 ? Math.PI / 2 : rand() * Math.PI * 2
    for (let i = 0; i < 40; i++) {
      ang += (rand() - 0.5) * 0.5
      x += Math.cos(ang) * 7
      y += Math.sin(ang) * 7
      pts.push([x, y])
    }
    for (const [ctx, style] of [
      [a, 'rgba(6,6,7,0.85)'],
      [p, packed(132, 0.4, 0.9)],
    ] as const) {
      ctx.strokeStyle = style
      ctx.lineWidth = 6 + rand() * 3
      ctx.lineCap = 'round'
      ctx.beginPath()
      pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)))
      ctx.stroke()
    }
  }

  // Open hairline cracks
  for (let k = 0; k < 18; k++) {
    const lengthwise = rand() < 0.55
    crack(a, p, rand, X((rand() - 0.5) * 13), rand() * S, 60 + rand() * 220, lengthwise ? Math.PI / 2 : rand() * Math.PI, 1 + rand() * 1.2)
  }

  // Oil drips in the lane centres and water sheen in the wheel paths
  for (let k = 0; k < 9; k++) {
    const lane = rand() < 0.5 ? -1 : 1
    stain(a, p, X(lane * (3.6 + (rand() - 0.5) * 1.2)), rand() * S, 14 + rand() * 30, 20 + rand() * 50, 0.35, 0.36)
  }
  for (let k = 0; k < 7; k++) {
    const c = wheels[Math.floor(rand() * wheels.length)]
    stain(a, p, X(c), rand() * S, 18 + rand() * 18, 60 + rand() * 90, 0.18, 0.37, '14,16,20')
  }

  // Expansion joint at each portal (the tile edge), split across the wrap
  for (const y of [0, S - 4]) {
    a.fillStyle = 'rgb(7,7,8)'
    a.fillRect(0, y, S, 4)
    p.fillStyle = packed(30, 0.55)
    p.fillRect(0, y, S, 4)
  }

  // Thermoplastic markings: drawn twice (colour and surface) with identical wear
  const drawMarks = (ctx: Ctx, ivory: string, amber: string, blue: string) => {
    ctx.fillStyle = ivory
    const cw = 0.15 * pxX
    for (const [z0, z1] of [
      [1.5, 4.5],
      [7.5, 10.5],
    ]) {
      ctx.fillRect(X(0) - cw / 2, z0 * pxZ, cw, (z1 - z0) * pxZ)
    }
    ctx.fillStyle = amber
    for (const side of [-1, 1]) ctx.fillRect(X(side * EDGE_LINE_X) - cw / 2, 0, cw, S)
    ctx.fillStyle = blue
    const bw = 0.08 * pxX
    for (const side of [-1, 1]) ctx.fillRect(X(side * BLUE_LINE_X) - bw / 2, 0, bw, S)
  }
  const marksA = canvas2d(S, S)
  drawMarks(marksA.ctx, 'rgb(226,222,210)', 'rgb(232,214,170)', 'rgb(110,166,220)')
  erode(marksA.ctx, S, S, 0x3a7e, 9000)
  const marksP = canvas2d(S, S)
  drawMarks(marksP.ctx, packed(168, 0.56), packed(168, 0.56), packed(168, 0.5))
  erode(marksP.ctx, S, S, 0x3a7e, 9000)
  a.globalAlpha = 0.92
  a.drawImage(marksA.c, 0, 0)
  a.globalAlpha = 1
  p.drawImage(marksP.c, 0, 0)

  return { map: toTexture(ac, true, maxAniso), packed: toTexture(pc, false, maxAniso) }
}

// ─── Apron slabs ─────────────────────────────────────────────────────────────

/** Metres covered by one apron texture tile; slabs are 6 m square. */
export const SLAB_TILE = 12

/**
 * Reinforced concrete apron: 6 m slabs with sawn joints, aggregate, corner
 * breaks, rust bleed, tyre scuffs and oil spots.
 */
export function slabTextures(maxAniso: number): SurfaceMaps {
  const S = 1024
  const rand = mulberry32(0x51ab)
  const N = 256
  const mottle = tileNoise(N, 4, 5, rand)
  const patch = tileNoise(N, 2, 3, rand)
  const { c: ac, ctx: a } = canvas2d(S, S)
  const { c: pc, ctx: p } = canvas2d(S, S)
  const aImg = a.createImageData(S, S)
  const pImg = p.createImageData(S, S)
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const i = (y * S + x) * 4
      const n = sampleNoise(mottle, N, x / S, y / S)
      const q = sampleNoise(patch, N, x / S, y / S)
      // Each slab cures to a slightly different tone
      const slab = ((x >> 9) + (y >> 9) * 2) % 4
      const grain = rand()
      let base = 46 + n * 22 + q * 10 + slab * 2.5 + (grain - 0.5) * 12
      let h = 128 + (n - 0.5) * 30 + (grain - 0.5) * 30
      let rough = 0.84 + (grain - 0.5) * 0.06
      if (grain > 0.985) {
        base += 18 + rand() * 20
        h += 30
      }
      if (q < 0.38) rough -= (0.38 - q) * 1.4
      rough = Math.min(0.9, Math.max(0.38, rough))
      aImg.data[i] = base + 1
      aImg.data[i + 1] = base + 1
      aImg.data[i + 2] = base + 3
      aImg.data[i + 3] = 255
      pImg.data[i] = Math.max(0, Math.min(255, h))
      pImg.data[i + 1] = rough * 255
      pImg.data[i + 3] = 255
    }
  }
  a.putImageData(aImg, 0, 0)
  p.putImageData(pImg, 0, 0)

  // Tyre scuffs: long dark arcs from turning forklifts and trailers
  for (let k = 0; k < 10; k++) {
    const cx = rand() * S
    const cy = rand() * S
    const r = 200 + rand() * 500
    const a0 = rand() * Math.PI * 2
    for (const off of [0, 22]) {
      a.strokeStyle = `rgba(14,14,15,${0.12 + rand() * 0.14})`
      a.lineWidth = 7 + rand() * 6
      a.beginPath()
      a.arc(cx, cy, r + off, a0, a0 + 0.4 + rand() * 0.6)
      a.stroke()
    }
  }
  // Rust bleed and oil spots
  for (let k = 0; k < 6; k++) stain(a, p, rand() * S, rand() * S, 20 + rand() * 40, 20 + rand() * 40, 0.22, 0.6, '70,44,28')
  for (let k = 0; k < 10; k++) stain(a, p, rand() * S, rand() * S, 10 + rand() * 30, 10 + rand() * 30, 0.4, 0.38)
  for (let k = 0; k < 14; k++) crack(a, p, rand, rand() * S, rand() * S, 50 + rand() * 180, rand() * Math.PI * 2, 1 + rand())
  // Corner breaks where slabs meet
  for (let k = 0; k < 4; k++) {
    const cx = (k & 1) * 512
    const cy = (k >> 1) * 512
    a.fillStyle = 'rgba(16,16,17,0.7)'
    p.fillStyle = packed(70, 0.9, 0.8)
    for (const ctx of [a, p]) {
      ctx.beginPath()
      ctx.moveTo(cx, cy)
      ctx.lineTo(cx + 10 + rand() * 22, cy + 2)
      ctx.lineTo(cx + 3, cy + 12 + rand() * 18)
      ctx.closePath()
      ctx.fill()
    }
  }
  // Sawn slab joints, split across the wrap
  for (const pos of [0, 510, S - 2]) {
    const w = pos === 510 ? 4 : 2
    a.fillStyle = 'rgb(10,10,11)'
    p.fillStyle = packed(26, 0.7)
    for (const ctx of [a, p]) {
      ctx.fillRect(pos, 0, w, S)
      ctx.fillRect(0, pos, S, w)
    }
  }
  return { map: toTexture(ac, true, maxAniso), packed: toTexture(pc, false, maxAniso) }
}

// ─── Stencils & grates ───────────────────────────────────────────────────────

/** Atlas cells, 2 columns × 4 rows. */
export const DECAL_COLS = 2
export const DECAL_ROWS = 4
export const DECAL_PORT = 6
export const DECAL_CHEVRON = 7

/** UV offset of an atlas cell (cell 0 is top-left of the canvas). */
export function decalCell(cell: number): [number, number] {
  const col = cell % DECAL_COLS
  const row = Math.floor(cell / DECAL_COLS)
  return [col / DECAL_COLS, 1 - (row + 1) / DECAL_ROWS]
}

/**
 * Road stencils: BAY 01–06, PORT / CORRIDOR and a double chevron. Text is laid
 * out for a driver heading toward the quay (the far end of each decal is the
 * top of its cell), and stretched lengthwise on the road like real stencils.
 */
export function stencilAtlas(maxAniso: number): THREE.CanvasTexture {
  const S = 1024
  const cw = S / DECAL_COLS
  const ch = S / DECAL_ROWS
  const { c, ctx } = canvas2d(S, S)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = 'rgb(228,224,212)'
  const cellOrigin = (cell: number) => [(cell % DECAL_COLS) * cw, Math.floor(cell / DECAL_COLS) * ch] as const
  for (let b = 0; b < 6; b++) {
    const [x, y] = cellOrigin(b)
    ctx.font = `700 ${Math.round(ch * 0.62)}px "Arial Narrow", "Helvetica Neue", Arial, sans-serif`
    ctx.fillText(`BAY 0${b + 1}`, x + cw / 2, y + ch / 2, cw * 0.9)
  }
  {
    const [x, y] = cellOrigin(DECAL_PORT)
    ctx.font = `700 ${Math.round(ch * 0.36)}px "Arial Narrow", "Helvetica Neue", Arial, sans-serif`
    // Nearest word at the bottom, read first by an approaching driver
    ctx.fillText('CORRIDOR', x + cw / 2, y + ch * 0.28, cw * 0.92)
    ctx.fillText('PORT', x + cw / 2, y + ch * 0.74, cw * 0.92)
  }
  {
    const [x, y] = cellOrigin(DECAL_CHEVRON)
    ctx.fillStyle = 'rgb(110,166,220)'
    for (const dy of [0.12, 0.52]) {
      ctx.beginPath()
      ctx.moveTo(x + cw * 0.5, y + ch * dy)
      ctx.lineTo(x + cw * 0.8, y + ch * (dy + 0.34))
      ctx.lineTo(x + cw * 0.68, y + ch * (dy + 0.34))
      ctx.lineTo(x + cw * 0.5, y + ch * (dy + 0.13))
      ctx.lineTo(x + cw * 0.32, y + ch * (dy + 0.34))
      ctx.lineTo(x + cw * 0.2, y + ch * (dy + 0.34))
      ctx.closePath()
      ctx.fill()
    }
  }
  erode(ctx, S, S, 0x5e7c, 26000)
  const tex = toTexture(c, true, maxAniso)
  tex.wrapS = THREE.ClampToEdgeWrapping
  tex.wrapT = THREE.ClampToEdgeWrapping
  return tex
}

/** Steel bar grating (bars along the texture's v axis). Albedo only; tiles freely. */
export function grateTexture(maxAniso: number): THREE.CanvasTexture {
  const S = 64
  const { c, ctx } = canvas2d(S, S)
  ctx.fillStyle = 'rgb(6,6,7)'
  ctx.fillRect(0, 0, S, S)
  ctx.fillStyle = 'rgb(92,96,102)'
  for (let x = 0; x < S; x += 8) ctx.fillRect(x + 1, 0, 3, S)
  ctx.fillStyle = 'rgb(70,74,80)'
  ctx.fillRect(0, 30, S, 3)
  return toTexture(c, true, maxAniso)
}
