import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const systems = [
  'Silnik',
  'Napęd',
  'Zawieszenie',
  'Hamulce',
  'Nadwozie',
  'Wnętrze',
  'Paliwo i wydech',
] as const
export type System = (typeof systems)[number]
export type Joint = 'Maska' | 'Drzwi' | 'Bagażnik'
export type Point = [number, number, number]
type Material = T.MeshStandardMaterial
export type Part = {
  name: string
  system: System
  description: string
  source: string
  group: T.Group
  shift: T.Vector3
  pivot: T.Vector3
  hinge?: { joint: Joint; axis: 'y' | 'z'; angle: number }
}
export const vector = (p: Point) => new T.Vector3(...p)
export const sides = [-1, 1]
export const front = -1.213
export const rear = 1.322
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const profile = (x: number, pairs: number[][]) => {
  for (let i = 1; i < pairs.length; i++) {
    const [a, b] = pairs[i - 1],
      [c, d] = pairs[i]
    if (x <= c) return mix(b, d, Math.max(0, (x - a) / (c - a)))
  }
  return pairs.at(-1)![1]
}

export function paint(color: string, roughness = 0.5, metalness = 0.12) {
  return new T.MeshStandardMaterial({ color, roughness, metalness, side: T.DoubleSide })
}
export function builder() {
  const parts: Part[] = []
  const body = paint('#edece8', 0.235, 0.34),
    trim = paint('#242426', 0.47),
    black = paint('#090c10', 0.65)
  const alloy = paint('#c2c7ca', 0.29, 0.74),
    steel = paint('#727880', 0.39, 0.7),
    chrome = paint('#e9eff2', 0.16, 0.85)
  const glass = paint('#26323a', 0.12, 0.46)
  glass.transparent = true
  glass.opacity = 0.72
  glass.depthWrite = false
  const rubber = paint('#191a1c', 0.85),
    fabric = paint('#373b43', 0.95, 0),
    amber = paint('#f9820b', 0.25)
  const red = paint('#ac0412', 0.19, 0.25),
    lens = paint('#e0ecf1', 0.2, 0.34)
  const pale = paint('#ededeb', 0.39),
    gold = paint('#c49a50', 0.38, 0.55)
  const root = new T.Group()
  let group: T.Group
  function part(
    system: System,
    name: string,
    description: string,
    source: string,
    shift: Point,
    pivot: Point = [0, 0, 0],
    hinge?: Part['hinge'],
  ) {
    group = new T.Group()
    group.position.set(...pivot)
    group.name = name
    root.add(group)
    parts.push({
      system,
      name,
      description,
      source,
      group,
      shift: vector(shift),
      pivot: vector(pivot),
      hinge,
    })
  }
  function mesh(geo: T.BufferGeometry, mat: Material, p: Point = [0, 0, 0], rot: Point = [0, 0, 0]) {
    const obj = new T.Mesh(geo, mat)
    obj.position.set(...p).sub(group.position)
    obj.rotation.set(...rot)
    group.add(obj)
    return obj
  }
  function box(mat: Material, p: Point, size: Point, r = 0.008, rot?: Point) {
    return mesh(
      r
        ? new RoundedBoxGeometry(
            ...size,
            Math.max(...size) < 0.35 ? 1 : 2,
            Math.min(r, Math.min(...size) / 2),
          )
        : new T.BoxGeometry(...size),
      mat,
      p,
      rot,
    )
  }
  function oval(mat: Material, p: Point, size: Point, rot?: Point) {
    return mesh(new T.SphereGeometry(1, 24, 14).scale(...size), mat, p, rot)
  }
  function cylinder(
    mat: Material,
    p: Point,
    r: number,
    h: number,
    axis: 'x' | 'y' | 'z' = 'y',
    segments = 32,
  ) {
    return mesh(new T.CylinderGeometry(r, r, h, segments), mat, p, [
      axis === 'z' ? Math.PI / 2 : 0,
      0,
      axis === 'x' ? Math.PI / 2 : 0,
    ])
  }
  function ring(mat: Material, p: Point, r: number, t: number, axis: 'x' | 'y' | 'z' = 'z') {
    return mesh(new T.TorusGeometry(r, t, t < 0.006 ? 6 : 9, r < 0.055 ? 28 : 52), mat, p, [
      axis === 'y' ? Math.PI / 2 : 0,
      axis === 'x' ? Math.PI / 2 : 0,
      0,
    ])
  }
  function pipe(mat: Material, r: number, points: Point[], steps = points.length * 3) {
    const curve = new T.CatmullRomCurve3(points.map(vector))
    return mesh(new T.TubeGeometry(curve, steps, r, r < 0.005 ? 5 : 8), mat)
  }
  function grid(mat: Material, u: number, v: number, point: (a: number, b: number) => Point) {
    const vertices: number[] = [],
      indices: number[] = []
    for (let i = 0; i <= u; i++)
      for (let j = 0; j <= v; j++) {
        vertices.push(...point(i / u, j / v))
        const k = i * (v + 1) + j
        if (i < u && j < v) indices.push(k, k + 1, k + v + 1, k + 1, k + v + 2, k + v + 1)
      }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
    geo.setIndex(indices)
    geo.computeVertexNormals()
    mesh(geo, mat)
  }
  function badge(
    text: string,
    p: Point,
    size: Point,
    frontFace: boolean,
    background: string,
    ink: string,
    horizontal = false,
  ) {
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 128
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = background
    ctx.fillRect(0, 0, 512, 128)
    ctx.fillStyle = ink
    ctx.font = 'bold 92px Arial'
    ctx.textAlign = 'center'
    ctx.fillText(text, 256, 98, 480)
    const mat = paint('#ffffff', 0.4, 0.15)
    mat.map = new T.CanvasTexture(canvas)
    mat.map.colorSpace = T.SRGBColorSpace
    const geo = new T.PlaneGeometry(size[2], size[1])
    if (horizontal) geo.rotateX(-Math.PI / 2)
    mesh(geo, mat, p, [0, frontFace ? -Math.PI / 2 : Math.PI / 2, 0])
  }

  // Batch fixed details by material within a selectable, independently moving part.
  function finish() {
    for (const { group } of parts) {
      const batches = new Map<Material, T.BufferGeometry[]>()
      for (const obj of group.children as T.Mesh<T.BufferGeometry, Material>[]) {
        obj.updateMatrix()
        const geo = obj.geometry
        // Preserve shared vertices in curved surfaces. RoundedBoxGeometry
        // has no index, so supply one for merging with indexed geometry.
        if (!geo.index) geo.setIndex(Array.from({ length: geo.attributes.position.count }, (_, i) => i))
        geo.applyMatrix4(obj.matrix)
        geo.deleteAttribute('uv1')
        if (!obj.material.map) geo.deleteAttribute('uv')
        if (!batches.has(obj.material)) batches.set(obj.material, [])
        batches.get(obj.material)!.push(geo)
      }
      group.clear()
      for (const [mat, geometries] of batches) {
        const object = new T.Mesh(mergeGeometries(geometries), mat.clone())
        group.add(object)
      }
    }
    return { root, parts }
  }
  return {
    part,
    mesh,
    box,
    oval,
    cylinder,
    ring,
    pipe,
    grid,
    badge,
    body,
    trim,
    black,
    alloy,
    steel,
    chrome,
    glass,
    rubber,
    fabric,
    amber,
    red,
    lens,
    pale,
    gold,
    finish,
  }
}
export type Builder = ReturnType<typeof builder>
