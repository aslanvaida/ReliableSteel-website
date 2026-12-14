/**
 * Real-time POV walk-through of a heavy structural steel bay that opens onto
 * a dense industrial port horizon: fabrication halls, pipe racks, storage
 * tanks, process columns and a crane forest along the quay.
 *
 * Everything is procedural (no image assets), so it stays sharp at any pixel
 * ratio. Repeated parts are instanced and every structural edge line goes into
 * one of three shared LineSegments, which keeps the whole scene under 30 draw
 * calls.
 *
 * The caller owns the clock and scroll state: call render(travel, time) each
 * frame with travel in [0, 1].
 */
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {
  DECAL_CHEVRON,
  DECAL_COLS,
  DECAL_PORT,
  DECAL_ROWS,
  GUTTER_X,
  HAZE_BAND,
  HAZE_HALO,
  HAZE_ORB,
  HAZE_POOL,
  HAZE_SHAFT,
  Haze,
  ROAD_TILE_L,
  ROAD_TILE_W,
  SLAB_TILE,
  decalCell,
  grateTexture,
  mulberry32,
  roadTextures,
  skyMaterial,
  slabTextures,
  stencilAtlas,
} from './steelSurfaces'

export interface SteelCorridor {
  render: (travel: number, time: number) => void
  resize: (width: number, height: number) => void
  dispose: () => void
  /** Draw calls in the last rendered frame (for diagnostics). */
  stats: () => { calls: number; triangles: number; pixelRatio: number }
}

const OBSIDIAN = 0x111214
const IVORY = 0xf4f4f2
const BRAND = 0x226fba
const BRAND_SOFT = 0x6ea6dc
const BEACON_RED = 0xd93b2b

const FLOOR_Y = -4.5
const HALF_SPAN = 9 // corridor column centre lines at x = ±9
const EAVE_Y = 12 // underside of the portal girder
const BAYS = 6 // corridor ends at z = -4 so the camera walks out into the open yard
const BAY = 12
const FIRST_FRAME_Z = 56
const ROOF_Z0 = 62
const ROOF_Z1 = -10
const QUAY_Z = -140
const EYE_Y = -2.6

const CAM_Z_START = 68
const CAM_Z_END = -46

const MAX_PIXEL_RATIO = 3
const ENV_SKY_GAIN = 9
const FOG_DENSITY = 0.0115
const ROAD_Z0 = 66
const ROAD_Z1 = -82 // the road stops short of the process columns at z ≈ -88
const BARRIER_X = 7.9
const BARRIER_LEN = 4
/** Lights penetrate the haze further than unlit structure does. */
const HAZE_FOG_DENSITY = 0.0065
const UP = new THREE.Vector3(0, 1, 0)

type Lines = number[]
const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)

function seg(out: Lines, a: THREE.Vector3, b: THREE.Vector3) {
  out.push(a.x, a.y, a.z, b.x, b.y, b.z)
}

function boxEdges(out: Lines, cx: number, cy: number, cz: number, w: number, h: number, d: number) {
  const x0 = cx - w / 2
  const x1 = cx + w / 2
  const y0 = cy - h / 2
  const y1 = cy + h / 2
  const z0 = cz - d / 2
  const z1 = cz + d / 2
  const c = [
    [x0, y0, z0],
    [x1, y0, z0],
    [x1, y1, z0],
    [x0, y1, z0],
    [x0, y0, z1],
    [x1, y0, z1],
    [x1, y1, z1],
    [x0, y1, z1],
  ]
  const e = [0, 1, 1, 2, 2, 3, 3, 0, 4, 5, 5, 6, 6, 7, 7, 4, 0, 4, 1, 5, 2, 6, 3, 7]
  for (let i = 0; i < e.length; i += 2) out.push(...c[e[i]], ...c[e[i + 1]])
}

function ringEdges(out: Lines, cx: number, y: number, cz: number, r: number, n = 48) {
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2
    const a1 = ((i + 1) / n) * Math.PI * 2
    out.push(cx + Math.cos(a0) * r, y, cz + Math.sin(a0) * r, cx + Math.cos(a1) * r, y, cz + Math.sin(a1) * r)
  }
}

/** Collects transforms for one InstancedMesh. */
class Instances {
  private readonly matrices: THREE.Matrix4[] = []
  add(pos: THREE.Vector3, scale: THREE.Vector3, quat = new THREE.Quaternion()) {
    this.matrices.push(new THREE.Matrix4().compose(pos, quat, scale))
  }
  get count() {
    return this.matrices.length
  }
  positions(): THREE.Vector3[] {
    return this.matrices.map((m) => new THREE.Vector3().setFromMatrixPosition(m))
  }
  build(geo: THREE.BufferGeometry, mat: THREE.Material): THREE.InstancedMesh {
    const mesh = new THREE.InstancedMesh(geo, mat, Math.max(1, this.matrices.length))
    this.matrices.forEach((m, i) => mesh.setMatrixAt(i, m))
    mesh.count = this.matrices.length
    mesh.instanceMatrix.needsUpdate = true
    mesh.computeBoundingSphere()
    return mesh
  }
}

/** Slender members as instances of one unit box, optionally echoed as a CAD centre line. */
class StrutSet {
  private readonly inst = new Instances()
  private readonly dir = new THREE.Vector3()
  add(a: THREE.Vector3, b: THREE.Vector3, thickness: number, lines?: Lines) {
    this.dir.subVectors(b, a)
    const len = this.dir.length()
    if (len < 1e-4) return
    this.dir.divideScalar(len)
    const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5)
    const quat = new THREE.Quaternion().setFromUnitVectors(UP, this.dir)
    this.inst.add(mid, new THREE.Vector3(thickness, len, thickness), quat)
    if (lines) seg(lines, a, b)
  }
  build(mat: THREE.Material) {
    return this.inst.build(new THREE.BoxGeometry(1, 1, 1), mat)
  }
}

function box(w: number, h: number, d: number, x: number, y: number, z: number, rotZ = 0): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(w, h, d)
  if (rotZ) g.rotateZ(rotZ)
  g.translate(x, y, z)
  return g
}

function merge(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const flat = parts.map((p) => (p.index ? p.toNonIndexed() : p))
  const merged = mergeGeometries(flat, false)
  parts.forEach((p) => p.dispose())
  flat.forEach((p) => p.dispose())
  if (!merged) throw new Error('geometry merge failed')
  return merged
}

function edgePositions(geo: THREE.BufferGeometry, threshold = 24): Float32Array {
  const edges = new THREE.EdgesGeometry(geo, threshold)
  const arr = (edges.getAttribute('position').array as Float32Array).slice()
  edges.dispose()
  return arr
}

// ─── Corridor ────────────────────────────────────────────────────────────────

/** One portal frame centred on z = 0: two H-section columns, a built-up girder, haunch gussets. */
function portalGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = []
  const colH = EAVE_Y - FLOOR_Y
  const colY = FLOOR_Y + colH / 2
  const depth = 0.72
  const flangeW = 0.62

  for (const side of [-1, 1]) {
    const cx = side * HALF_SPAN
    parts.push(box(0.07, colH, flangeW, cx - depth / 2, colY, 0))
    parts.push(box(0.07, colH, flangeW, cx + depth / 2, colY, 0))
    parts.push(box(depth, colH, 0.05, cx, colY, 0))
    parts.push(box(1.35, 0.09, 1.15, cx, FLOOR_Y + 0.045, 0))
    parts.push(box(1.0, 0.07, 0.9, cx, EAVE_Y - 0.035, 0))
    const inner = cx - side * (depth / 2)
    const g = 2.5
    const shape = new THREE.Shape()
    shape.moveTo(0, 0)
    shape.lineTo(-side * g, 0)
    shape.lineTo(0, -g)
    shape.closePath()
    const gusset = new THREE.ExtrudeGeometry(shape, { depth: 0.08, bevelEnabled: false })
    gusset.translate(inner, EAVE_Y, -0.04)
    parts.push(gusset)
    parts.push(box(Math.hypot(g, g), 0.06, 0.5, inner - side * (g / 2), EAVE_Y - g / 2, 0, (side * Math.PI) / 4))
    parts.push(box(depth - 0.08, 0.05, flangeW - 0.08, cx, EAVE_Y - g, 0))
    // Bolt group on the base plate
    for (const bx of [-0.48, 0.48]) {
      for (const bz of [-0.4, 0.4]) {
        const bolt = new THREE.CylinderGeometry(0.05, 0.05, 0.12, 8)
        bolt.translate(cx + bx, FLOOR_Y + 0.12, bz)
        parts.push(bolt)
      }
    }
  }

  const span = HALF_SPAN * 2 + 0.9
  parts.push(box(span, 1.4, 0.06, 0, EAVE_Y + 0.7, 0))
  parts.push(box(span, 0.07, 0.62, 0, EAVE_Y + 0.035, 0))
  parts.push(box(span, 0.07, 0.62, 0, EAVE_Y + 1.365, 0))
  for (let x = -HALF_SPAN + 1.5; x <= HALF_SPAN - 1.5; x += 3) {
    parts.push(box(0.04, 1.26, 0.56, x, EAVE_Y + 0.7, 0))
  }
  return merge(parts)
}

/** Longitudinal crane runway beams and an overhead travelling crane bridge. */
function runwayGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = []
  const zFar = FIRST_FRAME_Z - (BAYS - 1) * BAY
  const len = FIRST_FRAME_Z - zFar + 4
  const zMid = (FIRST_FRAME_Z + zFar) / 2
  const runY = 6.2
  for (const side of [-1, 1]) {
    const x = side * (HALF_SPAN - 0.95)
    parts.push(box(0.05, 0.9, len, x, runY, zMid))
    parts.push(box(0.5, 0.06, len, x, runY + 0.45, zMid))
    parts.push(box(0.5, 0.06, len, x, runY - 0.45, zMid))
    parts.push(box(0.1, 0.12, len, x, runY + 0.54, zMid))
    for (let i = 0; i < BAYS; i++) {
      const z = FIRST_FRAME_Z - i * BAY
      parts.push(box(0.6, 0.06, 0.5, side * (HALF_SPAN - 0.65), runY - 0.48, z))
      parts.push(box(0.6, 0.7, 0.05, side * (HALF_SPAN - 0.65), runY - 0.85, z))
    }
  }
  const bz = 14
  const by = runY + 1.25
  for (const dz of [-0.9, 0.9]) {
    parts.push(box(HALF_SPAN * 2 - 1.6, 1.1, 0.05, 0, by, bz + dz))
    parts.push(box(HALF_SPAN * 2 - 1.6, 0.05, 0.42, 0, by + 0.55, bz + dz))
    parts.push(box(HALF_SPAN * 2 - 1.6, 0.05, 0.42, 0, by - 0.55, bz + dz))
  }
  for (const side of [-1, 1]) parts.push(box(0.7, 0.7, 3.6, side * (HALF_SPAN - 0.95), runY + 0.95, bz))
  parts.push(box(2.2, 0.8, 2.4, -2.5, by + 0.95, bz))
  parts.push(box(0.9, 1.0, 0.9, -2.5, by - 1.2, bz))
  parts.push(box(0.05, 3.2, 0.05, -2.5, by - 3.3, bz))
  return merge(parts)
}

function addSpaceFrame(struts: StrutSet, nodes: Instances, lines: Lines) {
  const yB = EAVE_Y + 1.45
  const yT = yB + 2.3
  const step = 3
  const xs: number[] = []
  for (let x = -HALF_SPAN; x <= HALF_SPAN + 1e-6; x += step) xs.push(x)
  const zs: number[] = []
  for (let z = ROOF_Z0; z >= ROOF_Z1 - 1e-6; z -= step) zs.push(z)
  const t = 0.09
  const nodeScale = new THREE.Vector3(1, 1, 1)
  for (const z of zs) for (let i = 0; i < xs.length - 1; i++) struts.add(v(xs[i], yB, z), v(xs[i + 1], yB, z), t, lines)
  for (const x of xs) for (let j = 0; j < zs.length - 1; j++) struts.add(v(x, yB, zs[j]), v(x, yB, zs[j + 1]), t, lines)
  for (const x of xs) for (const z of zs) nodes.add(v(x, yB, z), nodeScale)
  for (let i = 0; i < xs.length - 1; i++) {
    for (let j = 0; j < zs.length - 1; j++) {
      const x = xs[i] + step / 2
      const z = zs[j] - step / 2
      const top = v(x, yT, z)
      nodes.add(top, nodeScale)
      struts.add(top, v(xs[i], yB, zs[j]), t * 0.8, lines)
      struts.add(top, v(xs[i + 1], yB, zs[j]), t * 0.8, lines)
      struts.add(top, v(xs[i], yB, zs[j + 1]), t * 0.8, lines)
      struts.add(top, v(xs[i + 1], yB, zs[j + 1]), t * 0.8, lines)
      if (i < xs.length - 2) struts.add(top, v(x + step, yT, z), t, lines)
      if (j < zs.length - 2) struts.add(top, v(x, yT, z - step), t, lines)
    }
  }
}

function addWallBracing(struts: StrutSet, lines: Lines) {
  const zA = FIRST_FRAME_Z
  const zB = FIRST_FRAME_Z - (BAYS - 1) * BAY
  for (const side of [-1, 1]) {
    const x = side * (HALF_SPAN + 0.42)
    for (const y of [-0.6, 3.6, 9.2]) struts.add(v(x, y, zA + 3), v(x, y, zB - 3), 0.14, lines)
    for (let i = 0; i < BAYS - 1; i += 2) {
      const z0 = FIRST_FRAME_Z - i * BAY
      const z1 = z0 - BAY
      struts.add(v(x, FLOOR_Y + 0.4, z0), v(x, EAVE_Y - 0.4, z1), 0.1, lines)
      struts.add(v(x, EAVE_Y - 0.4, z0), v(x, FLOOR_Y + 0.4, z1), 0.1, lines)
    }
  }
}

// ─── Lattice helpers ─────────────────────────────────────────────────────────

/** Square lattice mast, optionally tapered (w0 at base → w1 at top). */
function lattice(
  struts: StrutSet,
  lines: Lines,
  cx: number,
  cz: number,
  y0: number,
  y1: number,
  w0: number,
  w1: number,
  panel: number,
  chord: number,
) {
  const corners = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ]
  const half = (y: number) => (w0 + (w1 - w0) * ((y - y0) / (y1 - y0))) / 2
  const p = (k: number, y: number) => v(cx + corners[k][0] * half(y), y, cz + corners[k][1] * half(y))
  for (let k = 0; k < 4; k++) struts.add(p(k, y0), p(k, y1), chord, lines)
  let flip = false
  for (let y = y0; y < y1 - 1e-6; y += panel) {
    const yn = Math.min(y + panel, y1)
    for (let k = 0; k < 4; k++) {
      const n = (k + 1) % 4
      struts.add(p(k, y), p(n, y), chord * 0.6, lines)
      if (flip) struts.add(p(k, y), p(n, yn), chord * 0.45, lines)
      else struts.add(p(n, y), p(k, yn), chord * 0.45, lines)
    }
    flip = !flip
  }
  for (let k = 0; k < 4; k++) struts.add(p(k, y1), p((k + 1) % 4, y1), chord * 0.6, lines)
}

/** Triangular lattice boom from origin along any direction. Returns the tip. */
function boom(
  struts: StrutSet,
  lines: Lines,
  origin: THREE.Vector3,
  dir: THREE.Vector3,
  len: number,
  depth: number,
  panel: number,
  chord = 0.22,
): THREE.Vector3 {
  const d = dir.clone().normalize()
  const s = new THREE.Vector3().crossVectors(d, UP)
  if (s.lengthSq() < 1e-6) s.set(1, 0, 0)
  s.normalize()
  const u = new THREE.Vector3().crossVectors(s, d).normalize()
  const at = (t: number) => origin.clone().addScaledVector(d, t)
  const a = (t: number) => at(t).addScaledVector(u, depth)
  const b = (t: number) => at(t).addScaledVector(s, -depth * 0.55)
  const c = (t: number) => at(t).addScaledVector(s, depth * 0.55)
  struts.add(a(0), a(len), chord, lines)
  struts.add(b(0), b(len), chord, lines)
  struts.add(c(0), c(len), chord, lines)
  const n = Math.floor(len / panel)
  for (let i = 0; i < n; i++) {
    const t0 = i * panel
    const t1 = t0 + panel
    struts.add(b(t0), c(t0), chord * 0.55, lines)
    struts.add(b(t0), a(t1), chord * 0.55, lines)
    struts.add(c(t0), a(t1), chord * 0.55, lines)
  }
  return a(len)
}

// ─── Industrial complex ──────────────────────────────────────────────────────

interface Industry {
  struts: StrutSet // background steel (instanced boxes)
  bgLines: Lines // 0.06 ivory
  fgLines: Lines // cobalt CAD lines
  cladding: Instances
  saw: Instances
  gable: Instances
  windows: Instances
  cylinders: Instances
  cones: Instances
  pipes: Instances
  beacons: Instances
  haze: Haze // additive floodlight shafts, halos and mist
}

interface HallSpec {
  side: 1 | -1
  x0: number // inner facade distance from the corridor axis
  width: number
  z0: number // near end
  len: number
  height: number
  roof: 'saw' | 'gable'
}

function addHall(ind: Industry, h: HallSpec) {
  const xa = h.side > 0 ? h.x0 : -h.x0 - h.width // min x
  const xc = xa + h.width / 2
  const zc = h.z0 - h.len / 2
  const top = FLOOR_Y + h.height
  ind.cladding.add(v(xc, FLOOR_Y + h.height / 2, zc), v(h.width, h.height, h.len))
  boxEdges(ind.bgLines, xc, FLOOR_Y + h.height / 2, zc, h.width, h.height, h.len)

  // Clerestory ribbon on the facade facing the corridor, and a second on tall halls
  const facadeX = h.side * (h.x0 - 0.08)
  ind.windows.add(v(facadeX, top - 2.1, zc), v(0.12, 1.1, h.len * 0.9))
  if (h.height > 18) ind.windows.add(v(facadeX, top - 7.4, zc), v(0.12, 0.7, h.len * 0.82))

  // Exposed external frame: columns, girts and X-bracing in alternate bays
  const fx = h.side * (h.x0 - 0.35)
  const bays = Math.max(2, Math.round(h.len / 6))
  const bay = h.len / bays
  for (let i = 0; i <= bays; i++) {
    const z = h.z0 - i * bay
    ind.struts.add(v(fx, FLOOR_Y, z), v(fx, top + 0.2, z), 0.36, ind.bgLines)
  }
  for (const y of [FLOOR_Y + h.height * 0.36, top - 3.4]) ind.struts.add(v(fx, y, h.z0), v(fx, y, h.z0 - h.len), 0.16)
  for (let i = 0; i < bays; i += 2) {
    const z0 = h.z0 - i * bay
    const z1 = z0 - bay
    ind.struts.add(v(fx, FLOOR_Y + 0.3, z0), v(fx, top - 0.4, z1), 0.12, ind.bgLines)
    ind.struts.add(v(fx, top - 0.4, z0), v(fx, FLOOR_Y + 0.3, z1), 0.12, ind.bgLines)
  }

  if (h.roof === 'saw') {
    const n = Math.max(3, Math.round(h.width / 5))
    const w = h.width / n
    const rise = 2.6
    for (let i = 0; i < n; i++) {
      const x = xa + i * w
      ind.saw.add(v(x, top, zc), v(w, rise, h.len))
      ind.windows.add(v(x + 0.06, top + rise * 0.46, zc), v(0.1, rise * 0.62, h.len * 0.94))
      const z0 = zc + h.len / 2
      const z1 = zc - h.len / 2
      for (const z of [z0, z1]) {
        seg(ind.bgLines, v(x, top, z), v(x + w, top, z))
        seg(ind.bgLines, v(x + w, top, z), v(x, top + rise, z))
        seg(ind.bgLines, v(x, top + rise, z), v(x, top, z))
      }
      seg(ind.bgLines, v(x, top + rise, z0), v(x, top + rise, z1))
    }
  } else {
    const rise = h.width * 0.17
    ind.gable.add(v(xc, top, zc), v(h.width, rise, h.len))
    for (const z of [zc + h.len / 2, zc - h.len / 2]) {
      seg(ind.bgLines, v(xa, top, z), v(xc, top + rise, z))
      seg(ind.bgLines, v(xc, top + rise, z), v(xa + h.width, top, z))
    }
    seg(ind.bgLines, v(xc, top + rise, zc + h.len / 2), v(xc, top + rise, zc - h.len / 2))
    // Ridge vent glazing
    ind.windows.add(v(xc, top + rise - 0.2, zc), v(1.4, 0.5, h.len * 0.86))
  }
}

function addHalls(ind: Industry, rand: () => number) {
  for (const side of [-1, 1] as const) {
    // Fabrication halls lining the corridor
    let z = 40
    while (z > -72) {
      const len = 22 + rand() * 18
      const x0 = 18 + rand() * 5
      const width = Math.min(55 - x0, 16 + rand() * 18)
      const height = 13 + rand() * 12
      addHall(ind, { side, x0, width, z0: z, len, height, roof: rand() < 0.55 ? 'saw' : 'gable' })
      // Taller back-row hall rising behind
      if (rand() < 0.6) {
        addHall(ind, {
          side,
          x0: x0 + width + 3,
          width: 14 + rand() * 10,
          z0: z - 4,
          len: len * 0.8,
          height: height + 6 + rand() * 8,
          roof: 'gable',
        })
      }
      z -= len + 5 + rand() * 4
    }
    // Low port warehouses near the quay
    let zq = -98
    while (zq > -132) {
      const len = 16 + rand() * 10
      addHall(ind, { side, x0: 26 + rand() * 6, width: 18 + rand() * 10, z0: zq, len, height: 10 + rand() * 4, roof: 'gable' })
      zq -= len + 4
    }
  }
}

/** Pipe-rack bridge crossing high over the corridor at depth z. */
function addPipeRack(ind: Industry, z: number) {
  const tiers = [19.2, 22.6]
  const half = 3
  const L = ind.fgLines
  for (const x of [-30, -14, 14, 30]) {
    for (const dz of [-half, half]) ind.struts.add(v(x, FLOOR_Y, z + dz), v(x, tiers[1] + 0.6, z + dz), 0.42, L)
    for (const y of tiers) ind.struts.add(v(x, y, z - half), v(x, y, z + half), 0.32, L)
    ind.struts.add(v(x, FLOOR_Y + 1, z - half), v(x, tiers[0], z + half), 0.14, L)
    ind.struts.add(v(x, tiers[0], z - half), v(x, tiers[1], z + half), 0.14, L)
  }
  // Warren trusses along both faces, spanning the corridor
  for (const dz of [-half, half]) {
    const zz = z + dz
    for (const y of tiers) ind.struts.add(v(-44, y, zz), v(44, y, zz), 0.24, L)
    let up = true
    for (let x = -30; x < 30 - 1e-6; x += 3) {
      const ya = up ? tiers[0] : tiers[1]
      const yb = up ? tiers[1] : tiers[0]
      ind.struts.add(v(x, ya, zz), v(x + 3, yb, zz), 0.12, L)
      up = !up
    }
  }
  // Parallel pipeline runs on both tiers
  const runs: [number, number][] = [
    [-2.2, 0.34],
    [-1.1, 0.55],
    [0, 0.26],
    [1.05, 0.46],
    [2.15, 0.3],
  ]
  tiers.forEach((y, ti) => {
    for (const [dz, r0] of runs) {
      const r = ti === 1 ? r0 * 0.8 : r0
      ind.pipes.add(v(0, y + 0.14 + r, z + dz), v(88, r, r))
    }
  })
}

/** Vertical storage tank with a spiral stair, roof ring and wind girder. */
function addTank(ind: Industry, cx: number, cz: number, r: number, h: number, phase: number) {
  ind.cylinders.add(v(cx, FLOOR_Y, cz), v(r, h, r))
  ind.cones.add(v(cx, FLOOR_Y + h, cz), v(r * 1.01, r * 0.16, r * 1.01))
  ringEdges(ind.bgLines, cx, FLOOR_Y + h, cz, r)
  ringEdges(ind.bgLines, cx, FLOOR_Y + 0.05, cz, r)
  ringEdges(ind.bgLines, cx, FLOOR_Y + h * 0.62, cz, r + 0.05, 40)
  const rs = r + 0.55
  const steps = 30
  let prev: THREE.Vector3 | null = null
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const a = phase + t * Math.PI * 1.6
    const p = v(cx + Math.cos(a) * rs, FLOOR_Y + t * h, cz + Math.sin(a) * rs)
    if (prev) ind.struts.add(prev, p, 0.12, ind.bgLines)
    prev = p
  }
  const n = 28
  for (let i = 0; i < n; i++) {
    const a0 = (i / n) * Math.PI * 2
    const a1 = ((i + 1) / n) * Math.PI * 2
    const y = FLOOR_Y + h + 1.05
    ind.struts.add(v(cx + Math.cos(a0) * r, y, cz + Math.sin(a0) * r), v(cx + Math.cos(a1) * r, y, cz + Math.sin(a1) * r), 0.06)
  }
}

/** Distillation / fractionation column with platforms, a ladder cage and a beacon. */
function addColumn(ind: Industry, cx: number, cz: number, r: number, h: number) {
  ind.cylinders.add(v(cx, FLOOR_Y, cz), v(r, h, r))
  ind.cones.add(v(cx, FLOOR_Y + h, cz), v(r, r * 0.55, r))
  ringEdges(ind.bgLines, cx, FLOOR_Y + h, cz, r, 32)
  for (let y = FLOOR_Y + 8; y < FLOOR_Y + h - 2; y += 8) {
    const rr = r + 1.1
    const n = 20
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2
      const a1 = ((i + 1) / n) * Math.PI * 2
      ind.struts.add(v(cx + Math.cos(a0) * rr, y, cz + Math.sin(a0) * rr), v(cx + Math.cos(a1) * rr, y, cz + Math.sin(a1) * rr), 0.1, ind.bgLines)
    }
  }
  ind.struts.add(v(cx + r + 0.4, FLOOR_Y, cz), v(cx + r + 0.4, FLOOR_Y + h, cz), 0.1, ind.bgLines)
  ind.beacons.add(v(cx, FLOOR_Y + h + r * 0.6, cz), v(1, 1, 1))
  // Floodlit vapour around the base of the column
  ind.haze.add(HAZE_ORB, v(cx, FLOOR_Y + 6, cz), r * 9 + 6, 14, 0xffa860, 0.05)
}

function addTransmissionTower(ind: Industry, cx: number, cz: number, h: number): THREE.Vector3[] {
  lattice(ind.struts, ind.bgLines, cx, cz, FLOOR_Y, FLOOR_Y + h, 8, 1.4, 4, 0.34)
  const tips: THREE.Vector3[] = []
  for (const [y, span] of [
    [h - 12, 7],
    [h - 7, 9],
    [h - 2, 6],
  ] as const) {
    const yy = FLOOR_Y + y
    ind.struts.add(v(cx - span, yy, cz), v(cx + span, yy, cz), 0.3, ind.bgLines)
    ind.struts.add(v(cx - span, yy, cz), v(cx, yy + 2.4, cz), 0.16, ind.bgLines)
    ind.struts.add(v(cx + span, yy, cz), v(cx, yy + 2.4, cz), 0.16, ind.bgLines)
    tips.push(v(cx - span, yy - 1.2, cz), v(cx + span, yy - 1.2, cz))
  }
  return tips
}

function addTowerCrane(ind: Industry, cx: number, cz: number, h: number, yaw: number, luff: number, jibLen: number) {
  const top = FLOOR_Y + h
  lattice(ind.struts, ind.bgLines, cx, cz, FLOOR_Y, top, 2.4, 2.4, 3.4, 0.32)
  const dir = v(Math.cos(yaw) * Math.cos(luff), Math.sin(luff), Math.sin(yaw) * Math.cos(luff))
  const tip = boom(ind.struts, ind.bgLines, v(cx, top, cz), dir, jibLen, 2.1, 3.6)
  const back = v(-Math.cos(yaw), 0, -Math.sin(yaw))
  const tail = boom(ind.struts, ind.bgLines, v(cx, top, cz), back, jibLen * 0.34, 1.5, 3.2)
  const peak = v(cx, top + 11, cz)
  ind.struts.add(v(cx - 1.2, top, cz - 1.2), peak, 0.26, ind.bgLines)
  ind.struts.add(v(cx + 1.2, top, cz + 1.2), peak, 0.26, ind.bgLines)
  ind.struts.add(peak, tip.clone().lerp(v(cx, top, cz), 0.35), 0.08, ind.bgLines)
  ind.struts.add(peak, tail, 0.08, ind.bgLines)
  // Counterweight block
  ind.struts.add(tail.clone().addScaledVector(UP, -2.2), tail.clone().addScaledVector(UP, 0.4), 1.6)
  ind.beacons.add(peak.clone().addScaledVector(UP, 0.5), v(0.8, 0.8, 0.8))
  // Mast floodlight falling through the haze
  ind.haze.add(HAZE_SHAFT, v(cx, FLOOR_Y + h / 2, cz), 12, h, 0xcfe0ff, 0.035)
}

/** Ship-to-shore quay crane: A-frame gantry, boom over the water (optionally raised). */
function addQuayCrane(ind: Industry, cx: number, cz: number, raised: number) {
  const top = 30
  const gx = 7 // half gantry along the quay (x)
  const gz = 8 // half gauge across the quay (z)
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) ind.struts.add(v(cx + sx * gx, FLOOR_Y, cz + sz * gz), v(cx + sx * gx, top, cz + sz * gz), 1.0, ind.bgLines)
    ind.struts.add(v(cx + sx * gx, top, cz - gz), v(cx + sx * gx, top, cz + gz), 1.0, ind.bgLines)
    ind.struts.add(v(cx + sx * gx, 9, cz - gz), v(cx + sx * gx, 9, cz + gz), 0.8, ind.bgLines)
    ind.struts.add(v(cx + sx * gx, FLOOR_Y + 1.5, cz - gz), v(cx + sx * gx, 9, cz + gz), 0.36, ind.bgLines)
  }
  for (const sz of [-1, 1]) ind.struts.add(v(cx - gx, top, cz + sz * gz), v(cx + gx, top, cz + sz * gz), 1.1, ind.bgLines)
  const hinge = v(cx, top + 2, cz - gz)
  // Boom over the water (−z), luffed by `raised` radians, plus the back-reach
  const out = v(0, Math.sin(raised), -Math.cos(raised))
  const tip = boom(ind.struts, ind.bgLines, hinge, out, raised > 0.4 ? 46 : 52, 2.4, 4)
  const backTip = boom(ind.struts, ind.bgLines, v(cx, top + 2, cz - gz), v(0, 0, 1), 26, 2.2, 4)
  const apex = v(cx, top + 18, cz - 2)
  for (const sx of [-1, 1]) {
    ind.struts.add(v(cx + sx * gx, top, cz - gz), apex, 0.6, ind.bgLines)
    ind.struts.add(v(cx + sx * gx, top, cz + gz), apex, 0.6, ind.bgLines)
  }
  ind.struts.add(apex, tip, 0.1, ind.bgLines)
  ind.struts.add(apex, backTip, 0.1, ind.bgLines)
  ind.beacons.add(apex.clone().addScaledVector(UP, 0.6), v(0.8, 0.8, 0.8))
  // Spreader floodlights under the gantry
  ind.haze.add(HAZE_SHAFT, v(cx, (FLOOR_Y + top) / 2, cz - gz), 18, top - FLOOR_Y, 0xdbe8ff, 0.05)
  ind.haze.add(HAZE_ORB, v(cx, top - 1, cz - gz), 10, 6, 0xdbe8ff, 0.05)
}

/** Heavy-lift goliath gantry straddling the end of the apron. */
function addGoliath(ind: Industry, cx: number, cz: number) {
  const span = 26
  const top = FLOOR_Y + 44
  for (const sx of [-1, 1]) {
    const x = cx + sx * span
    lattice(ind.struts, ind.bgLines, x, cz, FLOOR_Y, top - 3, 5, 3, 4.4, 0.5)
  }
  for (const dz of [-1.6, 1.6]) {
    ind.struts.add(v(cx - span - 4, top, cz + dz), v(cx + span + 4, top, cz + dz), 1.4, ind.bgLines)
    ind.struts.add(v(cx - span - 4, top - 3.2, cz + dz), v(cx + span + 4, top - 3.2, cz + dz), 0.7, ind.bgLines)
    let up = true
    for (let x = cx - span; x < cx + span - 1e-6; x += 4) {
      ind.struts.add(v(x, up ? top - 3.2 : top, cz + dz), v(x + 4, up ? top : top - 3.2, cz + dz), 0.3, ind.bgLines)
      up = !up
    }
  }
  ind.beacons.add(v(cx - span, top + 1, cz), v(1, 1, 1))
  ind.beacons.add(v(cx + span, top + 1, cz), v(1, 1, 1))
}

/** Offshore jacket structure in the water beyond the quay. */
function addJacket(ind: Industry, cx: number, cz: number) {
  const y0 = FLOOR_Y - 2
  const y1 = 34
  const base = 10
  const head = 4.2
  const at = (y: number) => base + (head - base) * ((y - y0) / (y1 - y0))
  const legs: [number, number][] = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ]
  const L = ind.bgLines
  for (const [sx, sz] of legs) ind.struts.add(v(cx + sx * base, y0, cz + sz * base), v(cx + sx * head, y1, cz + sz * head), 0.9, L)
  const levels = [y0, 4, 13, 22, y1]
  for (let l = 0; l < levels.length; l++) {
    const y = levels[l]
    const r = at(y)
    for (let k = 0; k < 4; k++) {
      const [ax, az] = legs[k]
      const [bx, bz] = legs[(k + 1) % 4]
      ind.struts.add(v(cx + ax * r, y, cz + az * r), v(cx + bx * r, y, cz + bz * r), 0.5, L)
      if (l < levels.length - 1) {
        const yn = levels[l + 1]
        const rn = at(yn)
        ind.struts.add(v(cx + ax * r, y, cz + az * r), v(cx + bx * rn, yn, cz + bz * rn), 0.35, L)
        ind.struts.add(v(cx + bx * r, y, cz + bz * r), v(cx + ax * rn, yn, cz + az * rn), 0.35, L)
      }
    }
  }
  for (const dy of [0, 4.5]) {
    for (let k = 0; k < 4; k++) {
      const [ax, az] = legs[k]
      const [bx, bz] = legs[(k + 1) % 4]
      ind.struts.add(v(cx + ax * 7, y1 + dy, cz + az * 7), v(cx + bx * 7, y1 + dy, cz + bz * 7), 0.5, L)
    }
  }
  for (const [sx, sz] of legs) ind.struts.add(v(cx + sx * 7, y1, cz + sz * 7), v(cx + sx * 7, y1 + 4.5, cz + sz * 7), 0.4, L)
  ind.struts.add(v(cx + 7, y1 + 4.5, cz), v(cx + 26, y1 + 22, cz), 0.35, L)
  ind.beacons.add(v(cx + 26, y1 + 22.6, cz), v(1, 1, 1))
}

function buildIndustry(ind: Industry) {
  const rand = mulberry32(0x7e51)

  addHalls(ind, rand)
  for (const z of [22, -6, -34, -62]) addPipeRack(ind, z)

  // Tank farms either side of the apron, beyond the halls
  for (const side of [-1, 1]) {
    for (let gz = -78; gz >= -120; gz -= 21) {
      for (let gx = 22; gx <= 76; gx += 20) {
        if (rand() < 0.18) continue
        const r = 5 + rand() * 4
        addTank(ind, side * (gx + rand() * 3), gz - rand() * 4, r, 9 + rand() * 8, rand() * Math.PI * 2)
      }
    }
    // A few tanks behind the back-row halls
    for (let gz = -26; gz >= -66; gz -= 20) addTank(ind, side * (74 + rand() * 8), gz, 6 + rand() * 3, 11 + rand() * 5, rand() * 6)
  }

  // Process / fractionation columns
  const columns: [number, number, number, number][] = [
    [-8, -92, 1.6, 46],
    [-4.2, -96, 1.15, 37],
    [6.5, -88, 1.9, 54],
    [10, -95, 1.1, 33],
    [-64, -52, 1.5, 44],
    [66, -58, 1.4, 40],
    [60, -104, 1.8, 50],
    [-58, -100, 1.3, 38],
  ]
  for (const [x, z, r, h] of columns) addColumn(ind, x, z, r, h)

  // Flare tower
  lattice(ind.struts, ind.bgLines, -46, -124, FLOOR_Y, FLOOR_Y + 72, 7, 1.6, 4.5, 0.36)
  ind.struts.add(v(-46, FLOOR_Y + 60, -124), v(-46, FLOOR_Y + 76, -124), 0.7, ind.bgLines)
  ind.beacons.add(v(-46, FLOOR_Y + 76.8, -124), v(1.1, 1.1, 1.1))
  ind.haze.add(HAZE_ORB, v(-46, FLOOR_Y + 79, -124), 20, 20, 0xff8a3c, 0.16)

  // Transmission line marching along the right flank, with catenary-ish conductors
  const towers = [
    [72, -36],
    [80, -82],
    [86, -128],
  ].map(([x, z]) => addTransmissionTower(ind, x, z, 40))
  for (let i = 0; i < towers.length - 1; i++) {
    for (let k = 0; k < towers[i].length; k++) {
      const a = towers[i][k]
      const b = towers[i + 1][k]
      const mid = a.clone().lerp(b, 0.5).addScaledVector(UP, -2.6)
      seg(ind.bgLines, a, mid)
      seg(ind.bgLines, mid, b)
    }
  }

  // Crane forest: tower/jib cranes inland, quay cranes along the waterfront
  const towerCranes: [number, number, number, number, number, number][] = [
    [-62, -22, 50, 0.35, 0.0, 34],
    [64, -30, 56, 2.7, 0.12, 38],
    [-40, -84, 44, -0.7, 0.32, 30],
    [44, -108, 52, 3.6, 0.0, 36],
    [-18, -114, 38, 0.9, 0.45, 26],
    [24, -72, 46, 2.2, 0.18, 32],
    [-72, -142, 58, 0.2, 0.0, 40],
    [78, -146, 48, 3.0, 0.25, 34],
  ]
  for (const [x, z, h, yaw, luff, len] of towerCranes) addTowerCrane(ind, x, z, h, yaw, luff, len)
  const quay: [number, number][] = [
    [-60, 0.0],
    [-38, 1.25],
    [-16, 0.0],
    [18, 1.32],
    [40, 0.0],
    [62, 1.2],
  ]
  for (const [x, raised] of quay) addQuayCrane(ind, x, QUAY_Z + 8, raised)
  addGoliath(ind, 0, -128)
  addJacket(ind, -24, -178)

  // Layered horizon mist: cool steel-blue scatter over the apron, sodium glow along the quay
  ind.haze.add(HAZE_BAND, v(0, FLOOR_Y + 7, -110), 260, 26, 0x6e8fb4, 0.05)
  ind.haze.add(HAZE_BAND, v(0, FLOOR_Y + 4, -150), 320, 22, 0xd9a46a, 0.045)
  ind.haze.add(HAZE_BAND, v(0, FLOOR_Y + 10, -190), 380, 40, 0x5d7a9c, 0.04)
  for (const side of [-1, 1]) ind.haze.add(HAZE_ORB, v(side * 48, FLOOR_Y + 5, -98), 60, 18, 0xffb070, 0.03)

  // Quay edge
  ind.struts.add(v(-110, FLOOR_Y - 0.6, QUAY_Z), v(110, FLOOR_Y - 0.6, QUAY_Z), 1.2, ind.bgLines)
}

// ─── Materials & environment ─────────────────────────────────────────────────

/** 256² brushed-steel grain: long horizontal streaks over fine noise. Used as roughness + bump. */
function brushedSteelTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 256
  const c = document.createElement('canvas')
  c.width = size
  c.height = size
  const ctx = c.getContext('2d')
  if (!ctx) throw new Error('2d context unavailable')
  const img = ctx.createImageData(size, size)
  const rand = mulberry32(0xb05e)
  for (let i = 0; i < size * size; i++) {
    const n = 205 + rand() * 40
    img.data[i * 4] = n
    img.data[i * 4 + 1] = n
    img.data[i * 4 + 2] = n
    img.data[i * 4 + 3] = 255
  }
  ctx.putImageData(img, 0, 0)
  for (let i = 0; i < 900; i++) {
    const y = rand() * size
    const len = 30 + rand() * 180
    const x = rand() * size
    const shade = rand() < 0.5 ? 255 : 170
    ctx.strokeStyle = `rgba(${shade},${shade},${shade},${0.06 + rand() * 0.12})`
    ctx.lineWidth = 0.5 + rand() * 0.8
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + len, y + (rand() - 0.5) * 1.2)
    ctx.stroke()
    // Wrap so the tile stays seamless
    ctx.beginPath()
    ctx.moveTo(x - size, y)
    ctx.lineTo(x - size + len, y)
    ctx.stroke()
  }
  const tex = new THREE.CanvasTexture(c)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.colorSpace = THREE.NoColorSpace
  tex.anisotropy = maxAniso
  tex.generateMipmaps = true
  tex.minFilter = THREE.LinearMipmapLinearFilter
  return tex
}

/**
 * Environment for reflections: the same sky palette as the visible dome (raised
 * in gain so it registers on metal), plus floodlight soft boxes, pre-filtered
 * with PMREM. Flanges pick up the warm sodium skyline and the cool zenith.
 */
function buildEnvironment(renderer: THREE.WebGLRenderer) {
  const envScene = new THREE.Scene()
  const dome = new THREE.Mesh(new THREE.SphereGeometry(50, 48, 24), skyMaterial({ fog: 0x1a1d22, scatter: BRAND, gain: ENV_SKY_GAIN, cloud: 0.6 }))
  envScene.add(dome)
  // Long overhead soft box down the corridor axis + a cool rim panel at the far end
  const panel = (w: number, h: number, intensity: number, color: number) =>
    new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity), side: THREE.DoubleSide }))
  const strip = panel(6, 60, 3.2, 0xffffff)
  strip.rotation.x = Math.PI / 2
  strip.position.set(0, 30, 0)
  const rim = panel(40, 8, 2.2, 0xcfe0f2)
  rim.position.set(0, 6, -40)
  const side = panel(10, 24, 1.6, 0xffffff)
  side.position.set(-40, 14, 10)
  side.rotation.y = Math.PI / 2
  envScene.add(strip, rim, side)

  const pmrem = new THREE.PMREMGenerator(renderer)
  const target = pmrem.fromScene(envScene, 0.015)
  envScene.traverse((o) => {
    const m = o as THREE.Mesh
    m.geometry?.dispose()
    ;(m.material as THREE.Material | undefined)?.dispose()
  })
  return { target, pmrem }
}

/** Corrugated cladding: rib shading computed from world position, faded out before it can alias. */
function claddingMaterial(): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({ color: 0x24282e, metalness: 0.6, roughness: 0.46 })
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vRsWorld;\nvarying vec3 vRsNormal;')
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        vec4 rsWp = vec4(transformed, 1.0);
        vec3 rsN = objectNormal;
        #ifdef USE_INSTANCING
          rsWp = instanceMatrix * rsWp;
          rsN = mat3(instanceMatrix) * rsN;
        #endif
        vRsWorld = (modelMatrix * rsWp).xyz;
        vRsNormal = normalize(mat3(modelMatrix) * rsN);`,
      )
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vRsWorld;\nvarying vec3 vRsNormal;')
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float rsAxis = abs(vRsNormal.x) > 0.5 ? vRsWorld.z : vRsWorld.x;
        float rsWall = 1.0 - step(0.5, abs(vRsNormal.y));
        float rsFw = fwidth(rsAxis);
        float rsFade = (1.0 - smoothstep(0.12, 0.4, rsFw)) * rsWall;
        float rsRib = 0.5 + 0.5 * sin(rsAxis * 6.2831853 / 0.85);
        float rsSeam = smoothstep(0.94, 1.0, abs(sin(rsAxis * 3.14159265 / 6.0)));
        diffuseColor.rgb *= mix(1.0, 0.8 + 0.3 * rsRib - 0.25 * rsSeam, rsFade);`,
      )
  }
  return mat
}

/** Visible sky: gradient, scatter, sodium skyline glow and a drifting fBm cloud deck. */
function skyDome(): THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial> {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(220, 64, 32), skyMaterial({ fog: OBSIDIAN, scatter: BRAND, gain: 1, cloud: 1 }))
  mesh.renderOrder = -1
  mesh.frustumCulled = false
  return mesh
}

/** World-planar UVs: u across x from x0, v along the walk from the first portal frame. */
function planarUV(geo: THREE.BufferGeometry, tileW: number, tileL: number, x0: number): THREE.BufferGeometry {
  const pos = geo.getAttribute('position')
  const uv = geo.getAttribute('uv') as THREE.BufferAttribute
  for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) - x0) / tileW, (FIRST_FRAME_Z - pos.getZ(i)) / tileL)
  uv.needsUpdate = true
  return geo
}

function scaleUV(geo: THREE.BufferGeometry, su: number, sv: number): THREE.BufferGeometry {
  const uv = geo.getAttribute('uv') as THREE.BufferAttribute
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv)
  return geo
}

function lineMesh(positions: ArrayLike<number>, mat: THREE.LineBasicMaterial): THREE.LineSegments {
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geo.computeBoundingSphere()
  return new THREE.LineSegments(geo, mat)
}

// ─── Scene ───────────────────────────────────────────────────────────────────

export function createSteelCorridor(canvas: HTMLCanvasElement): SteelCorridor {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    stencil: false,
    powerPreference: 'high-performance',
  })
  let pixelRatio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO)
  renderer.setPixelRatio(pixelRatio)
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.18
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.setClearColor(OBSIDIAN, 1)

  const scene = new THREE.Scene()
  scene.fog = new THREE.FogExp2(OBSIDIAN, FOG_DENSITY)

  const { target: envTarget, pmrem } = buildEnvironment(renderer)
  scene.environment = envTarget.texture
  scene.environmentIntensity = 0.5

  const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 260)

  scene.add(new THREE.HemisphereLight(0x8fb8e6, OBSIDIAN, 1.1))
  const sun = new THREE.DirectionalLight(IVORY, 2.2)
  sun.position.set(-26, 34, 18)
  sun.target.position.set(6, 0, -20)
  scene.add(sun, sun.target)
  const cobalt = new THREE.PointLight(BRAND, 18, 45, 1.6)
  scene.add(cobalt)

  // Materials
  const grain = brushedSteelTexture(renderer.capabilities.getMaxAnisotropy())
  grain.repeat.set(1, 6)
  const steel = new THREE.MeshStandardMaterial({
    color: 0x1c2026,
    metalness: 0.86,
    roughness: 0.28 / 0.88, // the grain map averages ~0.88, so the mean lands on 0.28
    roughnessMap: grain,
    bumpMap: grain,
    bumpScale: 0.35,
  })
  const farSteel = new THREE.MeshStandardMaterial({ color: 0x1c2026, metalness: 0.86, roughness: 0.3 })
  const railSteel = new THREE.MeshStandardMaterial({ color: 0x3a4048, metalness: 1, roughness: 0.18 })
  const pipeSteel = new THREE.MeshStandardMaterial({ color: 0x2b3139, metalness: 0.78, roughness: 0.3 })
  const tankSteel = new THREE.MeshStandardMaterial({ color: 0x262b32, metalness: 0.7, roughness: 0.34 })
  const waterMat = new THREE.MeshStandardMaterial({ color: 0x0d0f12, metalness: 1, roughness: 0.14 })
  const cladding = claddingMaterial()
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x1f2328, metalness: 0.6, roughness: 0.5, side: THREE.DoubleSide })
  const glazing = new THREE.MeshStandardMaterial({
    color: 0x0d1a26,
    emissive: BRAND_SOFT,
    emissiveIntensity: 0.45,
    metalness: 0.2,
    roughness: 0.4,
  })
  const beaconMat = new THREE.MeshBasicMaterial({ color: BEACON_RED, toneMapped: false })
  const edgeIvory = new THREE.LineBasicMaterial({ color: IVORY, transparent: true, opacity: 0.14, depthWrite: false })
  const edgeBlue = new THREE.LineBasicMaterial({ color: BRAND_SOFT, transparent: true, opacity: 0.18, depthWrite: false })
  const edgeFar = new THREE.LineBasicMaterial({ color: IVORY, transparent: true, opacity: 0.06, depthWrite: false })

  const ivoryLines: Lines = []
  const blueLines: Lines = []
  const farLines: Lines = []

  const sky = skyDome()
  scene.add(sky)

  // Corridor portals: one merged frame, instanced along z
  const portalGeo = portalGeometry()
  const portals = new Instances()
  for (let i = 0; i < BAYS; i++) portals.add(v(0, 0, FIRST_FRAME_Z - i * BAY), v(1, 1, 1))
  scene.add(portals.build(portalGeo, steel))
  const portalEdges = edgePositions(portalGeo)
  for (let i = 0; i < BAYS; i++) {
    const dz = FIRST_FRAME_Z - i * BAY
    for (let k = 0; k < portalEdges.length; k += 3) ivoryLines.push(portalEdges[k], portalEdges[k + 1], portalEdges[k + 2] + dz)
  }

  const runwayGeo = runwayGeometry()
  scene.add(new THREE.Mesh(runwayGeo, steel))
  ivoryLines.push(...edgePositions(runwayGeo))

  // Space-frame roof + wall bracing
  const roof = new StrutSet()
  const nodes = new Instances()
  addSpaceFrame(roof, nodes, blueLines)
  addWallBracing(roof, blueLines)
  scene.add(roof.build(steel))
  scene.add(nodes.build(new THREE.IcosahedronGeometry(0.17, 1), steel))

  // Industrial complex
  const ind: Industry = {
    struts: new StrutSet(),
    bgLines: farLines,
    fgLines: blueLines,
    cladding: new Instances(),
    saw: new Instances(),
    gable: new Instances(),
    windows: new Instances(),
    cylinders: new Instances(),
    cones: new Instances(),
    pipes: new Instances(),
    beacons: new Instances(),
    haze: new Haze(),
  }
  buildIndustry(ind)
  scene.add(ind.struts.build(farSteel))
  scene.add(ind.cladding.build(new THREE.BoxGeometry(1, 1, 1), cladding))

  const sawShape = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(1, 0), new THREE.Vector2(0, 1)])
  const sawGeo = new THREE.ExtrudeGeometry(sawShape, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5)
  scene.add(ind.saw.build(sawGeo, roofMat))
  const gableShape = new THREE.Shape([new THREE.Vector2(-0.5, 0), new THREE.Vector2(0.5, 0), new THREE.Vector2(0, 1)])
  const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5)
  scene.add(ind.gable.build(gableGeo, roofMat))
  scene.add(ind.windows.build(new THREE.BoxGeometry(1, 1, 1), glazing))

  const cylGeo = new THREE.CylinderGeometry(1, 1, 1, 64, 1, false).translate(0, 0.5, 0)
  scene.add(ind.cylinders.build(cylGeo, tankSteel))
  const coneGeo = new THREE.ConeGeometry(1, 1, 64, 1, true).translate(0, 0.5, 0)
  scene.add(ind.cones.build(coneGeo, tankSteel))
  const pipeGeo = new THREE.CylinderGeometry(1, 1, 1, 20, 1, true).rotateZ(Math.PI / 2)
  scene.add(ind.pipes.build(pipeGeo, pipeSteel))
  scene.add(ind.beacons.build(new THREE.IcosahedronGeometry(0.42, 1), beaconMat))

  // Ground: procedural PBR apron slabs to the quay, port roadway down the axis, water beyond
  const maxAniso = renderer.capabilities.getMaxAnisotropy()
  const slab = slabTextures(maxAniso)
  const road = roadTextures(maxAniso)
  const atlas = stencilAtlas(maxAniso)
  const grate = grateTexture(maxAniso)
  const textures: THREE.Texture[] = [grain, slab.map, slab.packed, road.map, road.packed, atlas, grate]

  const floorMat = new THREE.MeshStandardMaterial({
    map: slab.map,
    roughnessMap: slab.packed,
    bumpMap: slab.packed,
    bumpScale: 0.9,
    color: 0xb8babe,
    metalness: 0.08,
    roughness: 1,
  })
  // Slab joints line up with the portal columns and frames
  const floorGeo = planarUV(
    new THREE.PlaneGeometry(260, 230).rotateX(-Math.PI / 2).translate(0, FLOOR_Y, (80 + QUAY_Z) / 2),
    SLAB_TILE,
    SLAB_TILE,
    -HALF_SPAN,
  )
  scene.add(new THREE.Mesh(floorGeo, floorMat))
  const waterGeo = new THREE.PlaneGeometry(420, 200).rotateX(-Math.PI / 2).translate(0, FLOOR_Y - 1.6, QUAY_Z - 100)
  scene.add(new THREE.Mesh(waterGeo, waterMat))

  const roadMat = new THREE.MeshStandardMaterial({
    map: road.map,
    roughnessMap: road.packed,
    bumpMap: road.packed,
    bumpScale: 0.8,
    color: 0xc4c6ca,
    metalness: 0.12,
    roughness: 1,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
  })
  const roadHalf = GUTTER_X + 0.3
  // Each texture tile is one bay long, so its sealed joint lands under every portal frame
  const roadGeo = planarUV(
    new THREE.PlaneGeometry(roadHalf * 2, ROAD_Z0 - ROAD_Z1).rotateX(-Math.PI / 2).translate(0, FLOOR_Y + 0.008, (ROAD_Z0 + ROAD_Z1) / 2),
    ROAD_TILE_W,
    ROAD_TILE_L,
    -ROAD_TILE_W / 2,
  )
  scene.add(new THREE.Mesh(roadGeo, roadMat))

  // Precast New Jersey barriers along both kerbs
  const jersey = new THREE.Shape(
    [
      [-0.305, 0],
      [0.305, 0],
      [0.305, 0.075],
      [0.21, 0.255],
      [0.075, 0.81],
      [-0.075, 0.81],
      [-0.21, 0.255],
      [-0.305, 0.075],
    ].map(([x, y]) => new THREE.Vector2(x, y)),
  )
  const segLen = BARRIER_LEN - 0.06
  const barrierGeo = new THREE.ExtrudeGeometry(jersey, { depth: segLen, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.012, bevelSegments: 1 })
  barrierGeo.translate(0, FLOOR_Y, -segLen / 2)
  // Extrude UVs are in metres: squeeze them into a joint-free patch of the slab maps
  const buv = barrierGeo.getAttribute('uv') as THREE.BufferAttribute
  for (let i = 0; i < buv.count; i++) buv.setXY(i, buv.getX(i) * 0.08 + 0.25, buv.getY(i) * 0.08 + 0.25)
  const barrierMat = new THREE.MeshStandardMaterial({
    color: 0x5f6266,
    roughness: 1,
    roughnessMap: slab.packed,
    bumpMap: slab.packed,
    bumpScale: 1.4,
    metalness: 0,
  })
  const barriers = new Instances()
  const markers: { pos: THREE.Vector3; scale: THREE.Vector3; color: THREE.Color }[] = []
  let bi = 0
  for (let z = ROAD_Z0 - BARRIER_LEN / 2; z > ROAD_Z1; z -= BARRIER_LEN, bi++) {
    for (const side of [-1, 1]) {
      barriers.add(v(side * BARRIER_X, 0, z), v(1, 1, 1))
      // Recessed retro-reflective delineator on the road face, alternating cobalt and red
      markers.push({
        pos: v(side * (BARRIER_X - 0.125), FLOOR_Y + 0.6, z),
        scale: v(0.03, 0.08, 0.18),
        color: new THREE.Color(bi % 2 ? BEACON_RED : BRAND_SOFT).multiplyScalar(0.9),
      })
    }
  }
  scene.add(barriers.build(barrierGeo, barrierMat))

  // Kerb lights every 6 m: amber at bay centres, cool white under the frames,
  // each with a soft pool reflected in the damp asphalt
  for (let z = FIRST_FRAME_Z + 6; z > ROAD_Z1; z -= 6) {
    const amber = Math.round((FIRST_FRAME_Z - z) / 6) % 2 !== 0
    const color = amber ? 0xffb35c : 0xdbe8ff
    for (const side of [-1, 1]) {
      markers.push({ pos: v(side * (BARRIER_X - 0.29), FLOOR_Y + 0.11, z), scale: v(0.03, 0.05, 0.36), color: new THREE.Color(color).multiplyScalar(1.4) })
      ind.haze.add(HAZE_POOL, v(side * (BARRIER_X - 1.25), FLOOR_Y + 0.03, z), 1.9, 3.8, color, amber ? 0.07 : 0.05)
    }
  }
  const markerMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ toneMapped: false }), markers.length)
  const mm = new THREE.Matrix4()
  const noRot = new THREE.Quaternion()
  markers.forEach((mk, i) => {
    markerMesh.setMatrixAt(i, mm.compose(mk.pos, noRot, mk.scale))
    markerMesh.setColorAt(i, mk.color)
  })
  markerMesh.computeBoundingSphere()
  scene.add(markerMesh)

  // Stormwater drain grates in the gutters at each bay centre, steel expansion
  // joint strips across the roadbed under each portal
  const grateMat = new THREE.MeshStandardMaterial({ map: grate, color: 0xb0b4ba, metalness: 0.85, roughness: 0.42 })
  const drainGeo = scaleUV(new THREE.BoxGeometry(0.46, 0.02, 0.9), 1.5, 1)
  const jointGeo = scaleUV(new THREE.BoxGeometry(roadHalf * 2, 0.02, 0.2), 48, 0.4)
  const drains = new Instances()
  const joints = new Instances()
  for (let z = FIRST_FRAME_Z + BAY / 2; z > ROAD_Z1; z -= BAY) {
    for (const side of [-1, 1]) drains.add(v(side * GUTTER_X, FLOOR_Y + 0.004, z), v(1, 1, 1))
  }
  for (let z = FIRST_FRAME_Z; z > ROAD_Z1; z -= BAY) joints.add(v(0, FLOOR_Y + 0.004, z), v(1, 1, 1))
  scene.add(drains.build(drainGeo, grateMat))
  scene.add(joints.build(jointGeo, grateMat))

  // Stencils: PORT CORRIDOR at the entrance, BAY 01–06 at each bay centre, and
  // direction chevrons in the outer lane strips (one instanced draw)
  const decalMat = new THREE.MeshStandardMaterial({
    map: atlas,
    transparent: true,
    depthWrite: false,
    roughness: 0.55,
    metalness: 0,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -4,
  })
  decalMat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 aCell;')
      .replace(
        '#include <uv_vertex>',
        `#include <uv_vertex>
        #ifdef USE_MAP
          vMapUv = vMapUv * vec2(${(1 / DECAL_COLS).toFixed(4)}, ${(1 / DECAL_ROWS).toFixed(4)}) + aCell;
        #endif`,
      )
  }
  const decals: { cell: number; x: number; z: number; w: number; l: number; flip?: boolean }[] = [{ cell: DECAL_PORT, x: 1.55, z: 62, w: 2.5, l: 5.6 }]
  for (let b = 0; b < BAYS; b++) decals.push({ cell: b, x: 1.55, z: FIRST_FRAME_Z - BAY / 2 - b * BAY, w: 2.4, l: 4.8 })
  for (let z = FIRST_FRAME_Z - 3; z > ROAD_Z1 + 4; z -= BAY) {
    decals.push({ cell: DECAL_CHEVRON, x: 5.4, z, w: 1.8, l: 3.6 })
    decals.push({ cell: DECAL_CHEVRON, x: -5.4, z: z - 6, w: 1.8, l: 3.6, flip: true })
  }
  const decalGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
  const cells = new Float32Array(decals.length * 2)
  const decalMesh = new THREE.InstancedMesh(decalGeo, decalMat, decals.length)
  const flipQ = new THREE.Quaternion().setFromAxisAngle(UP, Math.PI)
  decals.forEach((d, i) => {
    decalMesh.setMatrixAt(i, mm.compose(v(d.x, FLOOR_Y + 0.016, d.z), d.flip ? flipQ : noRot, v(d.w, 1, d.l)))
    cells.set(decalCell(d.cell), i * 2)
  })
  decalGeo.setAttribute('aCell', new THREE.InstancedBufferAttribute(cells, 2))
  decalMesh.computeBoundingSphere()
  decalMesh.renderOrder = 1
  scene.add(decalMesh)

  // Halos around every aviation beacon, then the whole haze set in one additive draw
  for (const b of ind.beacons.positions()) ind.haze.add(HAZE_HALO, b, 7, 7, BEACON_RED, 0.2)
  const haze = ind.haze.build(HAZE_FOG_DENSITY)
  scene.add(haze)
  const hazeUniforms = (haze.material as THREE.ShaderMaterial).uniforms

  const railParts: THREE.BufferGeometry[] = []
  const railZ0 = 66
  const railZ1 = QUAY_Z + 2
  for (const x of [-3.6, 3.6]) {
    railParts.push(box(0.16, 0.16, railZ0 - railZ1, x, FLOOR_Y + 0.08, (railZ0 + railZ1) / 2))
    railParts.push(box(0.5, 0.04, railZ0 - railZ1, x, FLOOR_Y + 0.02, (railZ0 + railZ1) / 2))
  }
  scene.add(new THREE.Mesh(merge(railParts), railSteel))

  // All structural edges in three draw calls
  scene.add(lineMesh(ivoryLines, edgeIvory))
  scene.add(lineMesh(blueLines, edgeBlue))
  scene.add(lineMesh(farLines, edgeFar))

  const lookTarget = new THREE.Vector3()
  let width = 1
  let height = 1

  // Adaptive resolution: if the GPU can't hold ~55fps at full density, step the
  // pixel ratio down (never below 1) instead of dropping frames.
  let lastFrame = 0
  let frameAcc = 0
  let frameCount = 0

  const adapt = () => {
    const now = performance.now()
    if (lastFrame) {
      const dt = now - lastFrame
      if (dt < 100) {
        frameAcc += dt
        frameCount++
        if (frameCount >= 90) {
          const avg = frameAcc / frameCount
          if (avg > 18.5 && pixelRatio > 1) {
            pixelRatio = Math.max(1, pixelRatio - 0.5)
            renderer.setPixelRatio(pixelRatio)
            renderer.setSize(width, height, false)
          }
          frameAcc = 0
          frameCount = 0
        }
      }
    }
    lastFrame = now
  }

  const render = (travel: number, time: number) => {
    adapt()
    const z = CAM_Z_START + (CAM_Z_END - CAM_Z_START) * travel
    // Once clear of the corridor the eye lifts a little to take in the skyline
    const lift = Math.max(0, (travel - 0.6) / 0.4) ** 2 * 3.2
    camera.position.set(Math.sin(time * 0.6) * 0.12, EYE_Y + lift + Math.sin(time * 0.3) * 0.06, z)
    lookTarget.set(0, 4.2 + travel * 2.4, z - 28)
    camera.lookAt(lookTarget)
    cobalt.position.set(0, 5.5, z - 14)
    sky.position.copy(camera.position)
    sky.material.uniforms.uTime.value = time
    // Aviation beacons: slow, subtle pulse
    const pulse = 0.55 + 0.45 * Math.max(0, Math.sin(time * 2.1))
    beaconMat.color.setHex(BEACON_RED).multiplyScalar(0.5 + pulse)
    hazeUniforms.uPulse.value = 0.4 + 0.6 * pulse
    renderer.render(scene, camera)
  }

  const resize = (w: number, h: number) => {
    if (w < 1 || h < 1) return
    width = w
    height = h
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.fov = camera.aspect < 0.8 ? 60 : 48
    camera.updateProjectionMatrix()
    lastFrame = 0
  }

  const dispose = () => {
    const mats = new Set<THREE.Material>()
    scene.traverse((obj) => {
      const mesh = obj as THREE.Mesh
      mesh.geometry?.dispose()
      const mat = mesh.material as THREE.Material | THREE.Material[] | undefined
      if (Array.isArray(mat)) mat.forEach((x) => mats.add(x))
      else if (mat) mats.add(mat)
      if ((obj as THREE.InstancedMesh).isInstancedMesh) (obj as THREE.InstancedMesh).dispose()
    })
    mats.forEach((m) => m.dispose())
    textures.forEach((t) => t.dispose())
    envTarget.dispose()
    pmrem.dispose()
    renderer.dispose()
    renderer.forceContextLoss()
  }

  const stats = () => ({ calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, pixelRatio })

  return { render, resize, dispose, stats }
}
