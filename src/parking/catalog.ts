import { PARKING_TYPES } from './config.ts'
import { classify } from './legality.ts'
import { verifications } from './verified-spots.ts'
import { coveredByArea, locateGeometry, readGeometry } from './geometry.ts'
import type { Geometry, Osm, Tags } from './geometry.ts'
import { record } from './overpass.ts'

export const KINDS = { lot: 'Parking', space: 'Stanowisko', street: 'Odcinek ulicy', site: 'Grupa miejsc' }
type Kind = keyof typeof KINDS
type Side = 'left' | 'right' | 'both' | 'unspecified'
export const SIDES = { left: 'lewa strona', right: 'prawa strona', both: 'obie strony', unspecified: 'strona niepodana' }
const parkingTypes: Record<string, string> = PARKING_TYPES
const orientations: Record<string, string> = {
  parallel: 'równoległe', perpendicular: 'prostopadłe', diagonal: 'ukośne',
}
const bannedValues = ['no', 'no_parking', 'no_stopping', 'prohibited', 'fire_lane']
const historicPermissions = ['private', 'customers', 'residents', 'permit', 'delivery', 'disabled']
const parkingField = /^(left|right|both)(?::(.*))?$/
const legacyField = /^(lane|condition)(?::(left|right|both))?(?::(.*))?$/

function cleanTags(raw: unknown): Tags {
  const tags: Tags = Object.create(null)
  if (record(raw)) for (const [key, value] of Object.entries(raw)) {
    if (typeof value === 'string') tags[key] = value.trim().slice(0, 1000)
  }
  return tags
}

function kindFor(tags: Tags): Kind | null {
  if (tags.site === 'parking' && tags.type === 'site') return 'site'
  if (tags.amenity === 'parking_space' || tags.parking_space && tags.parking_space !== 'no') return 'space'
  if (tags.amenity === 'parking') return 'lot'
  if (tags.highway) return 'street'
  if (parkingTypes[tags.parking]) return 'lot'
  return null
}

function scopedTags(tags: Tags, side: Side) {
  const result: Tags = Object.create(null)
  const scopes: Side[] = side === 'unspecified' ? ['unspecified'] : side === 'both' ? ['unspecified', 'both'] : ['unspecified', 'both', side]
  for (const scope of scopes) {
    for (const [name, value] of Object.entries(tags)) {
      if (!name.startsWith('parking:')) continue
      const suffix = name.slice(8)
      const current = parkingField.exec(suffix)
      const old = legacyField.exec(suffix)
      if (old && (old[2] ?? 'unspecified') === scope) {
        const key = old[1] === 'lane' ? 'parking' : 'condition'
        result[old[3] ? `${key}:${old[3]}` : key] = value
      }
      if (!old && !current && scope === 'unspecified') result[suffix === 'conditional' ? 'parking:conditional' : suffix] = value
    }
    for (const [name, value] of Object.entries(tags)) {
      const current = parkingField.exec(name.slice(8))
      if (name.startsWith('parking:') && current?.[1] === scope) result[current[2] || 'parking'] = value
    }
  }
  // Old lane values sometimes encoded the direction instead of the position.
  if (orientations[result.parking]) {
    result.orientation ||= result.parking
    result.parking = ''
  }
  result.parking ||= result.parking === '' ? '' : tags.parking
  if (historicPermissions.includes(result.condition)) result.access ||= result.condition
  if (result.condition === 'loading_zones') result.restriction ||= 'loading_only'
  // Road tags describe access to the road. Only the scoped properties above
  // describe users permitted to park; explicit road access limits remain useful.
  for (const key of ['access', 'motorcar', 'motor_vehicle', 'vehicle']) {
    if (!result[key] && ['no', 'private', 'permit'].includes(tags[key])) result[key] = tags[key]
  }
  result.highway = tags.highway
  return result
}

function streetSides(tags: Tags): Side[] {
  const sides: Side[] = []
  if (Object.keys(tags).some(k => /^parking:(?:(?:lane|condition):)?left(?::|$)/.test(k))) sides.push('left')
  if (Object.keys(tags).some(k => /^parking:(?:(?:lane|condition):)?right(?::|$)/.test(k))) sides.push('right')
  const both = Object.keys(tags).some(k => /^parking:(?:(?:lane|condition):)?both(?::|$)/.test(k))
  if (sides.length === 1 && (both || tags.parking || tags['parking:lane'])) sides.push(sides[0] === 'left' ? 'right' : 'left')
  if (!sides.length) sides.push(both ? 'both' : 'unspecified')
  return sides
}

function evidence(tags: Tags) {
  const parking = tags.parking
  return parking !== 'separate' && parking !== 'no_data' && (
    !!parkingTypes[parking] || bannedValues.includes(parking) || parking === 'yes' || parking === 'marked'
    || !!tags.orientation || !!tags.condition || !!tags.restriction || !!tags['parking:conditional']
    || !!tags['condition:conditional'] || !!tags['restriction:conditional']
    || Object.keys(tags).some(key => /^condition:\d+(?::|$)/.test(key))
  )
}

function capacity(value?: string) {
  return value && /^\d+$/.test(value) && Number.isSafeInteger(Number(value)) ? Number(value) : null
}

function objectKey(element: Osm) {
  return `${element.type}/${element.id}`
}

function normalize(element: Osm, tags: Tags, kind: Kind, geometry: Geometry, now: number, side?: Side) {
  const position = locateGeometry(geometry)
  if (!position.qualifies || !position.anchor) return null
  const parking = tags.parking ?? ''
  const id = side && side !== 'unspecified' ? `${objectKey(element)}:${side}` : objectKey(element)
  const reserved = kind === 'space' && (tags.parking_space === 'disabled' || ['yes', 'designated', 'only'].includes(tags.disabled)
    || capacity(tags['capacity:disabled']) === 1)
  const disabledCapacity = capacity(tags['capacity:disabled'])
  const accessible = reserved || ['yes', 'designated', 'only'].includes(tags.disabled)
    || tags['capacity:disabled'] === 'yes' || (disabledCapacity !== null && disabledCapacity > 0) || tags.parking_space === 'disabled'
  const typeLabel = parkingTypes[parking] ?? KINDS[kind]
  const verification = verifications[id]
  const matched = verification?.osmUpdatedAt === element.timestamp ? verification : undefined
  const legality = classify(tags, parking, reserved, geometry.incomplete, matched, now)
  return {
    id, osm: { type: element.type, id: element.id, updatedAt: element.timestamp },
    name: (legality.verification && matched?.name) || element.tags?.name || (kind === 'space' && element.tags?.ref ? `Stanowisko ${element.tags.ref}` : typeLabel),
    typeLabel, kind, side, geometry, point: position.anchor, distance: position.distance,
    crossesBoundary: position.outside, accessible, reserved, legality, disabledCapacity,
    capacity: capacity(tags.capacity), orientation: orientations[tags.orientation ?? tags['parking:orientation']] ?? null,
    tags,
  }
}

export type Spot = NonNullable<ReturnType<typeof normalize>>

function sameFacility(a: Spot, b: Spot) {
  if (a.kind !== 'lot' || b.kind !== 'lot' || a.name !== b.name || !a.tags.name
    || a.geometry.points.length !== 1 || !b.geometry.areas.length || !coveredByArea(a.point, b.geometry)) return false
  // Collapse a named POI inside its matching outline only when no tags would be lost.
  return Object.entries(a.tags).every(([key, value]) => b.tags[key] === value)
}

export function buildCatalog(elements: unknown[], now = Date.now()) {
  const index = new Map<string, Osm>()
  for (const raw of elements) {
    if (!record(raw) || !['node', 'way', 'relation'].some(type => raw.type === type)
      || typeof raw.id !== 'number' || !Number.isSafeInteger(raw.id) || raw.id <= 0) continue
    const item = { ...raw, tags: cleanTags(raw.tags) } as Osm
    const key = objectKey(item)
    const previous = index.get(key)
    // Keep the most complete copy of an object if API results repeat it.
    if (!previous || Object.keys(item.tags ?? {}).length > Object.keys(previous.tags ?? {}).length) index.set(key, { ...previous, ...item })
    else index.set(key, { ...item, ...previous })
  }
  const spots: Spot[] = []
  let withoutGeometry = 0
  for (const item of index.values()) {
    const raw = item.tags ?? {}
    const kind = kindFor(raw)
    if (!kind || raw.amenity === 'parking_entrance') continue
    const candidates = kind === 'street' ? streetSides(raw).flatMap(side => {
      const tags = scopedTags(raw, side)
      return evidence(tags) ? [{ tags, side }] : []
    }) : [{ tags: { ...raw, orientation: raw['parking:orientation'] ?? raw.orientation,
      restriction: raw.restriction ?? raw['parking:restriction'],
      fee: raw.fee ?? raw['parking:fee'] }, side: undefined }]
    if (!candidates.length) continue
    const geometry = readGeometry(item, index, kind === 'street' || raw.area === 'no')
    if (!geometry.points.length && !geometry.lines.length && !geometry.areas.length) withoutGeometry++
    for (const { tags, side } of candidates) {
      const spot = normalize(item, tags, kind, geometry, now, side)
      if (spot) spots.push(spot)
    }
  }
  return {
    spots: spots.filter(spot => !spots.some(other => other !== spot && sameFacility(spot, other)))
      .sort((a, b) => a.distance - b.distance || a.id.localeCompare(b.id)),
    withoutGeometry,
  }
}

export const FILTERS = {
  all: 'Wszystkie', confirmed: 'Potwierdzone', conditional: 'Warunkowe', unverified: 'Niezweryfikowane',
  prohibited: 'Zakaz lub brak dostępu', onsite: 'Sprawdź na miejscu',
  public: 'Publiczne', private: 'Prywatne', accessible: 'Dla osób z niepełnosprawnościami',
  free: 'Bezpłatne', paid: 'Płatne',
}

export type Filter = keyof typeof FILTERS

export function filterSpots(spots: Spot[], filter: Filter, query: string) {
  const strip = (text: string) => text.toLocaleLowerCase('pl').normalize('NFD')
    .replace(/\p{Diacritic}/gu, '').replace(/ł/g, 'l').trim()
  const search = strip(query)
  return spots.filter(spot => {
    const { legality } = spot
    const match = filter === 'all' || filter === legality.status || filter === legality.access
      || filter === legality.fee || filter === 'paid' && legality.canCharge || filter === 'accessible' && spot.accessible
    return match && (!search || strip(`${spot.name} ${spot.typeLabel} ${spot.orientation ?? ''} ${KINDS[spot.kind]}`).includes(search))
  })
}
