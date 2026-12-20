import { RADIUS, SCHOOL } from './config.ts'
import { record } from './overpass.ts'

export type Coord = { lat: number; lon: number }
export type Area = { outer: Coord[]; holes: Coord[][] }
export type Geometry = { points: Coord[]; lines: Coord[][]; areas: Area[]; incomplete: boolean }
export type Member = { type: string; ref: number; role: string; lat?: number; lon?: number; geometry?: unknown[] }
export type Tags = Record<string, string>
export type Osm = {
  id: number; type: 'node' | 'way' | 'relation'; tags?: Tags; timestamp?: string
  lat?: number; lon?: number; geometry?: unknown[]; members?: Member[]
}

const rad = Math.PI / 180
const equator = 6378137
const eccentricitySquared = 0.00669437999014

// WGS84 local tangent scale at Żary. Distortion is sub-metre over this area.
function scales(at: Coord) {
  const phi = at.lat * rad
  const w = Math.sqrt(1 - eccentricitySquared * Math.sin(phi) ** 2)
  return [rad * equator * Math.cos(phi) / w, rad * equator * (1 - eccentricitySquared) / w ** 3]
}

export function radiusBounds(center = SCHOOL, radius = RADIUS): [Coord, Coord] {
  const [x, y] = scales(center)
  return [{ lat: center.lat - radius / y, lon: center.lon - radius / x },
    { lat: center.lat + radius / y, lon: center.lon + radius / x }]
}

export function radiusOutline(center = SCHOOL, radius = RADIUS): Coord[] {
  const [x, y] = scales(center)
  return Array.from({ length: 96 }, (_, index) => {
    const angle = 2 * Math.PI * index / 96
    return { lat: center.lat + Math.sin(angle) * radius / y, lon: center.lon + Math.cos(angle) * radius / x }
  })
}

export function coordinate(input: unknown): Coord | null {
  if (!record(input)) return null
  const { lat, lon } = input
  return typeof lat === 'number' && typeof lon === 'number'
    && Math.abs(lat) <= 90 && Math.abs(lon) <= 180 ? { lat, lon } : null
}

const same = (a: Coord, b: Coord) => a.lat === b.lat && a.lon === b.lon

function closed(points: Coord[]) {
  return points.length >= 4 && same(points[0], points[points.length - 1])
    && new Set(points.map(point => `${point.lat},${point.lon}`)).size >= 3
}

function runs(raw: unknown) {
  const paths: Coord[][] = []
  let current: Coord[] = []
  let incomplete = !Array.isArray(raw) || !raw.length
  for (const value of Array.isArray(raw) ? raw : []) {
    const point = coordinate(value)
    if (point) current.push(point)
    else {
      incomplete = true
      if (current.length) paths.push(current)
      current = []
    }
  }
  if (current.length) paths.push(current)
  return { paths, incomplete }
}

function joinRings(segments: Coord[][]) {
  const pending = [...segments]
  const rings: Coord[][] = []
  const open: Coord[][] = []
  while (pending.length) {
    let path = pending.pop()!
    while (path.length > 1 && !closed(path)) {
      const first = path[0]
      const last = path[path.length - 1]
      const match = pending.findIndex(part => part.length > 1 && [part[0], part[part.length - 1]]
        .some(end => same(end, first) || same(end, last)))
      if (match < 0) break
      const [part] = pending.splice(match, 1)
      if (same(last, part[0])) path = [...path, ...part.slice(1)]
      else if (same(last, part[part.length - 1])) path = [...path, ...part.slice(0, -1).reverse()]
      else if (same(first, part[part.length - 1])) path = [...part.slice(0, -1), ...path]
      else path = [...part.slice(1).reverse(), ...path]
    }
    if (closed(path)) rings.push(path)
    else open.push(path)
  }
  return { rings, open }
}

function inside(point: Coord, ring: Coord[]) {
  let result = false
  for (let i = 1; i < ring.length; i++) {
    const [a, b] = [ring[i - 1], ring[i]]
    if ((a.lat > point.lat) !== (b.lat > point.lat)
      && point.lon < (b.lon - a.lon) * (point.lat - a.lat) / (b.lat - a.lat) + a.lon) result = !result
  }
  return result
}

export function readGeometry(
  element: Osm,
  index: Map<string, Osm>,
  asLine = false,
  visited = new Set<number>(),
): Geometry {
  const result: Geometry = { points: [], lines: [], areas: [], incomplete: false }
  function keepPaths(paths: Coord[][]) {
    for (const path of paths) {
      if (path.length === 1) result.points.push(path[0])
      else result.lines.push(path)
    }
  }
  if (element.type === 'node') {
    const point = coordinate(element)
    if (point) result.points.push(point)
    else result.incomplete = true
  } else if (element.type === 'way') {
    const { paths, incomplete } = runs(element.geometry)
    if (!asLine && !incomplete && closed(paths[0])) result.areas.push({ outer: paths[0], holes: [] })
    else keepPaths(paths)
    result.incomplete = incomplete
  } else if (visited.has(element.id) || !Array.isArray(element.members) || !element.members.length) {
    result.incomplete = true
  } else if (element.tags?.type === 'multipolygon' || element.tags?.type === 'boundary') {
    const outer: Coord[][] = []
    const inner: Coord[][] = []
    for (const member of element.members) {
      if (member?.type !== 'way' || !['', 'outer', 'inner'].includes(member.role)) continue
      const { paths, incomplete } = runs(index.get(`way/${member.ref}`)?.geometry ?? member.geometry)
      result.incomplete ||= incomplete
      if (incomplete) keepPaths(paths)
      else (member.role === 'inner' ? inner : outer).push(...paths)
    }
    const shells = joinRings(outer)
    const holes = joinRings(inner)
    result.incomplete ||= !shells.rings.length || !!shells.open.length || !!holes.open.length
    keepPaths([...shells.open, ...holes.open])
    // Missing holes or outlines make the fill uncertain, even for a closed shell.
    if (result.incomplete) keepPaths([...shells.rings, ...holes.rings])
    else {
      result.areas = shells.rings.map(ring => ({ outer: ring, holes: [] }))
      for (const hole of holes.rings) {
        const owner = result.areas.find(area => hole.every(point => inside(point, area.outer)))
        if (owner) owner.holes.push(hole)
        else {
          result.incomplete = true
          keepPaths([hole])
        }
      }
      if (result.incomplete) {
        keepPaths(result.areas.flatMap(area => [area.outer, ...area.holes]))
        result.areas = []
      }
    }
  } else {
    const ancestry = new Set([...visited, element.id])
    for (const member of element.members) {
      if (!member || !['node', 'way', 'relation'].includes(member.type)
        || ['entrance', 'exit', 'access', 'label'].includes(member.role)) continue
      const item = index.get(`${member.type}/${member.ref}`)
      if (item?.tags?.amenity === 'parking_entrance' || item?.tags?.service === 'parking_aisle') continue
      // A parking site is a group. Only named parking members or an explicit
      // perimeter contribute, never an inferred hull between its members.
      if (element.tags?.type === 'site'
        && !['perimeter', 'outer', 'parking', 'parking_space'].includes(member.role)
        && !['parking', 'parking_space'].includes(item?.tags?.amenity ?? '')
        && item?.tags?.site !== 'parking' && !item?.tags?.parking && !item?.tags?.parking_space) continue
      const source = item ?? { ...member, id: member.ref, type: member.type as Osm['type'] }
      const part = readGeometry(source, index, !!source.tags?.highway, ancestry)
      result.points.push(...part.points)
      result.lines.push(...part.lines)
      result.areas.push(...part.areas)
      result.incomplete ||= part.incomplete
    }
    result.incomplete ||= !result.points.length && !result.lines.length && !result.areas.length
  }
  return result
}

type RelativePoint = { x: number; y: number; coord: Coord }

export function locateGeometry(geometry: Geometry, center = SCHOOL) {
  const [sx, sy] = scales(center)
  const relative = (coord: Coord): RelativePoint => ({
    x: (coord.lon - center.lon) * sx, y: (coord.lat - center.lat) * sy, coord,
  })
  let distance = Infinity
  let anchor: Coord | null = null
  let outside = false
  function include(point: RelativePoint) {
    const d = Math.hypot(point.x, point.y)
    if (d < distance) {
      distance = d
      anchor = point.coord
    }
  }
  function vertex(point: Coord) {
    const p = relative(point)
    outside ||= Math.hypot(p.x, p.y) > RADIUS
    include(p)
    return p
  }
  function path(points: Coord[]) {
    let previous: RelativePoint | undefined
    for (const coordinate of points) {
      const point = vertex(coordinate)
      if (previous) {
        const dx = point.x - previous.x
        const dy = point.y - previous.y
        const square = dx ** 2 + dy ** 2
        if (square) {
          const t = -(previous.x * dx + previous.y * dy) / square
          if (t > 0 && t < 1) {
            const x = previous.x + t * dx
            const y = previous.y + t * dy
            include({ x, y, coord: { lat: center.lat + y / sy, lon: center.lon + x / sx } })
          }
        }
      }
      previous = point
    }
  }
  geometry.points.forEach(vertex)
  geometry.lines.forEach(path)
  for (const area of geometry.areas) {
    path(area.outer)
    area.holes.forEach(path)
    if (inside(center, area.outer) && !area.holes.some(hole => inside(center, hole))) {
      include({ x: 0, y: 0, coord: center })
    }
  }
  return { distance, anchor, outside, qualifies: distance <= RADIUS + 0.000001 }
}

export function coveredByArea(point: Coord, geometry: Geometry) {
  return geometry.areas.some(area => inside(point, area.outer) && !area.holes.some(hole => inside(point, hole)))
}

export function clipLinesToRadius(lines: Coord[][], radius: number, center = SCHOOL) {
  const [sx, sy] = scales(center)
  const clipped: Coord[][] = []
  for (const line of lines) {
    let run: Coord[] | undefined
    for (let i = 1; i < line.length; i++) {
      const start = line[i - 1]
      const end = line[i]
      const x = (start.lon - center.lon) * sx
      const y = (start.lat - center.lat) * sy
      const dx = (end.lon - start.lon) * sx
      const dy = (end.lat - start.lat) * sy
      const a = dx * dx + dy * dy
      if (!a) continue
      const b = x * dx + y * dy
      const discriminant = b * b - a * (x * x + y * y - radius * radius)
      const root = Math.sqrt(discriminant)
      const enter = Math.max(0, (-b - root) / a)
      const exit = Math.min(1, (-b + root) / a)
      if (!(enter < exit)) {
        run = undefined
        continue
      }
      const first = enter === 0 ? start : { lon: start.lon + enter * (end.lon - start.lon), lat: start.lat + enter * (end.lat - start.lat) }
      const last = exit === 1 ? end : { lon: start.lon + exit * (end.lon - start.lon), lat: start.lat + exit * (end.lat - start.lat) }
      if (!run || enter > 0) {
        run = [first]
        clipped.push(run)
      }
      run.push(last)
      if (exit < 1) run = undefined
    }
  }
  return clipped
}
