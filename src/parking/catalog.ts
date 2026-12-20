import { PARKING_TYPES, RADIUS } from './config.ts'
import { parkingObservations, roadObservations } from './orientation-observations.ts'
import { classify } from './legality.ts'
import { verifications } from './verified-spots.ts'
import { clipLinesToRadius, coveredByArea, locateGeometry, readGeometry } from './geometry.ts'
import type { Geometry, Osm, Tags } from './geometry.ts'
import { record, STREET_HIGHWAYS, STREET_SURVEY_RADIUS } from './overpass.ts'
import type { LocalObservation } from './wroclawska-observations.ts'

export const KINDS = { lot: 'Parking', space: 'Stanowisko', street: 'Odcinek ulicy', site: 'Grupa miejsc', context: 'Odcinek do sprawdzenia', sidewalk: 'Chodnik' }
type Kind = keyof typeof KINDS
type Side = 'left' | 'right' | 'both' | 'unspecified'
export const SIDES = { left: 'lewa strona', right: 'prawa strona', both: 'obie strony', unspecified: 'strona niepodana' }
const parkingTypes: Record<string, string> = PARKING_TYPES
const orientations: Record<string, string> = {
  parallel: 'równoległe', perpendicular: 'prostopadłe', diagonal: 'ukośne',
}
const legacyPositions: Record<string, string> = { on_street: 'lane', lay_by: 'layby' }
const roadTypes = new Set(STREET_HIGHWAYS.split('|'))
const forward = ['yes', '1', 'true']
const backward = ['-1', 'reverse']

function motorcarOneWay(tags: Tags) {
  return tags['oneway:motorcar'] ?? tags['oneway:motor_vehicle'] ?? tags['oneway:vehicle'] ?? tags.oneway
}

function hasNamedRoadContext(tags: Tags) {
  return tags.name && roadTypes.has(tags.highway) && !['roundabout', 'circular'].includes(tags.junction)
    && (forward.includes(motorcarOneWay(tags)) || backward.includes(motorcarOneWay(tags))
      || ['sidewalk', 'sidewalk:left', 'sidewalk:right', 'sidewalk:both']
        .some(key => ['yes', 'both', 'left', 'right', 'separate'].includes(tags[key])))
}

function sidewalkDescription(tags: Tags, oneWay: boolean, reverse: boolean) {
  const either = ['yes', 'separate']
  const both = either.includes(tags['sidewalk:both']) || tags.sidewalk === 'both'
  const left = tags['sidewalk:left'] ? either.includes(tags['sidewalk:left']) : both || tags.sidewalk === 'left'
  const right = tags['sidewalk:right'] ? either.includes(tags['sidewalk:right']) : both || tags.sidewalk === 'right'
  if (left && right) return 'Po obu stronach wg OSM'
  if (left || right) {
    const side = left !== reverse ? 'Po lewej stronie' : 'Po prawej stronie'
    return oneWay ? side : `${side} wg kierunku drogi w OSM`
  }
  if (tags.sidewalk === 'no' || tags['sidewalk:both'] === 'no') return 'Brak wg OSM'
  return either.includes(tags.sidewalk) ? 'Oznaczony, strona niepodana' : 'Brak danych'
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
        if (old[1] === 'lane' && orientations[old[3]] && (legacyPositions[value] || parkingTypes[value])) {
          result.orientation = old[3]
          const base = tags[old[2] ? `parking:lane:${old[2]}` : 'parking:lane']
          if (!['no', 'no_parking', 'no_stopping', 'separate', 'no_data'].includes(base)) {
            result.parking = legacyPositions[value] ?? value
          }
        } else if (old[1] === 'lane' && orientations[value] && !old[3]) {
          result.orientation = value
        } else {
          result[old[3] ? `${key}:${old[3]}` : key] = value
        }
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
  result.parking ||= tags.parking
  result.parking = legacyPositions[result.parking] ?? result.parking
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
  const key = objectKey(element)
  const context = kind === 'context' || kind === 'sidewalk'
  const id = context ? `${key}:${kind}` : side && side !== 'unspecified' ? `${key}:${side}` : key
  const documentedOrientation = orientations[tags.orientation ?? tags['parking:orientation']] || null
  const observed = (context ? roadObservations : parkingObservations)[key]
  const observation = observed?.osmUpdatedAt === element.timestamp ? observed : undefined
  const orientationSource = documentedOrientation ? undefined : observation?.orientation
  const reserved = kind === 'space' && (tags.parking_space === 'disabled' || ['yes', 'designated', 'only'].includes(tags.disabled)
    || capacity(tags['capacity:disabled']) === 1)
  const disabledCapacity = capacity(tags['capacity:disabled'])
  const accessible = reserved || ['yes', 'designated', 'only'].includes(tags.disabled)
    || tags['capacity:disabled'] === 'yes' || (disabledCapacity !== null && disabledCapacity > 0) || tags.parking_space === 'disabled'
  const typeLabel = parkingTypes[parking] ?? KINDS[kind]
  const raw = element.tags ?? {}
  const reverse = backward.includes(motorcarOneWay(raw))
  const oneWay = forward.includes(motorcarOneWay(raw)) || reverse
  const verification = verifications[id]
  const matched = verification?.osmUpdatedAt === element.timestamp ? verification : undefined
  const inTunnel = kind === 'context' && raw.tunnel === 'yes'
  const legality = context ? {
    ...classify({}, '', false, true),
    status: inTunnel ? 'prohibited' as const : 'onsite' as const,
    reason: inTunnel ? 'Odcinek jest oznaczony w OSM jako tunel. Art. 49 ust. 1 pkt 3 zakazuje zatrzymywania pojazdu w tunelu.'
      : kind === 'sidewalk' ? 'To chodnik zmapowany w OSM. Sprawdź oznakowanie, sposób ustawienia pojazdu i wolne przejście dla pieszych.'
        : 'Zasady postoju przy tej ulicy wymagają sprawdzenia oznakowania i warunków na miejscu.',
  } : classify(tags, parking, reserved, geometry.incomplete, matched, now)
  return {
    id, osm: { type: element.type, id: element.id, updatedAt: element.timestamp },
    name: (legality.verification && matched?.name) || element.tags?.name
      || (observation?.street && `${typeLabel} · ${observation.street}`)
      || (kind === 'space' && element.tags?.ref ? `Stanowisko ${element.tags.ref}` : typeLabel),
    typeLabel, kind, side, geometry, point: position.anchor, distance: position.distance,
    crossesBoundary: position.outside, accessible, reserved, legality, disabledCapacity,
    capacity: capacity(tags.capacity),
    orientation: documentedOrientation ?? (orientationSource ? orientations[orientationSource] : null),
    orientationSource,
    observation,
    oneWay,
    trafficSide: reverse ? side === 'left' ? 'right' : side === 'right' ? 'left' : side : side,
    sidewalk: sidewalkDescription(raw, oneWay, reverse),
    sidewalkWidth: kind === 'sidewalk' ? raw.width : undefined,
    tags,
  }
}

type OsmSpot = NonNullable<ReturnType<typeof normalize>>
export type Spot = Omit<OsmSpot, 'osm'> & { osm?: OsmSpot['osm']; local?: LocalObservation }

function normalizeLocal(local: LocalObservation): Spot | null {
  const { id, name, kind, line } = local
  const bay = kind === 'lot'
  const geometry: Geometry = { points: [], areas: [], lines: [line], incomplete: false }
  const position = locateGeometry(geometry)
  if (!position.qualifies || !position.anchor) return null
  const typeLabel = bay ? PARKING_TYPES.street_side : KINDS.sidewalk
  return {
    id, name, kind, typeLabel, local, geometry, point: position.anchor, distance: position.distance,
    crossesBoundary: position.outside, accessible: false, reserved: false, disabledCapacity: null,
    capacity: null, orientation: bay ? orientations.parallel : null, orientationSource: bay ? 'parallel' : undefined,
    tags: bay ? { parking: 'street_side' } : {},
    legality: {
      ...classify({}, '', false, true),
      status: 'onsite',
      reason: bay ? 'Na ortofotomapie widać poszerzenie przy jezdni. Aktualne zasady postoju i dostęp wymagają sprawdzenia na miejscu.'
        : 'To odcinek chodnika do oceny na miejscu. Sprawdź oznakowanie, ustawienie pojazdu i wolne przejście dla pieszych.',
    },
    oneWay: false, sidewalk: 'Brak danych', sidewalkWidth: undefined, side: undefined, trafficSide: undefined, observation: undefined,
  }
}

function sameFacility(a: Spot, b: Spot) {
  if (a.kind !== 'lot' || b.kind !== 'lot' || a.name !== b.name || !a.tags.name
    || a.geometry.points.length !== 1 || !b.geometry.areas.length || !coveredByArea(a.point, b.geometry)) return false
  // Collapse a named POI inside its matching outline only when no tags would be lost.
  return Object.entries(a.tags).every(([key, value]) => b.tags[key] === value)
}

export function buildCatalog(elements: unknown[], now = Date.now(), localObservations: LocalObservation[] = []) {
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
  const roads: Spot[] = []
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
    const sidewalk = item.type === 'way' && raw.highway === 'footway' && raw.footway === 'sidewalk' && raw.tunnel !== 'yes'
    const namedRoad = item.type === 'way' && kind === 'street' && raw.name && roadTypes.has(raw.highway)
      && !['roundabout', 'circular'].includes(raw.junction)
    if (!candidates.length && !namedRoad && !sidewalk) continue
    const geometry = readGeometry(item, index, kind === 'street' || raw.area === 'no')
    if ((namedRoad || sidewalk) && geometry.lines.length) {
      const radius = namedRoad && hasNamedRoadContext(raw) ? RADIUS : STREET_SURVEY_RADIUS
      const part = { ...geometry, points: [], areas: [], lines: clipLinesToRadius(geometry.lines, radius) }
      const road = normalize(item, {}, sidewalk ? 'sidewalk' : 'context', part, now)
      if (road) roads.push(road)
    }
    if (!candidates.length) continue
    if (!geometry.points.length && !geometry.lines.length && !geometry.areas.length) withoutGeometry++
    for (const { tags, side } of candidates) {
      const spot = normalize(item, tags, kind, geometry, now, side)
      if (spot) spots.push(spot)
    }
  }
  const sidewalkReviews: Spot[] = []
  for (const local of localObservations) {
    const spot = normalizeLocal(local)
    if (spot?.kind === 'sidewalk') sidewalkReviews.push(spot)
    else if (spot) spots.push(spot)
  }
  return {
    spots: spots.filter(spot => !spots.some(other => other !== spot && sameFacility(spot, other)))
      .sort((a, b) => a.distance - b.distance || a.id.localeCompare(b.id)),
    roads: roads.sort((a, b) => a.distance - b.distance || a.name.localeCompare(b.name, 'pl')),
    sidewalkReviews,
    withoutGeometry,
  }
}

export const FILTERS = {
  all: 'Wszystkie', confirmed: 'Potwierdzone', conditional: 'Warunkowe', unverified: 'Niezweryfikowane',
  prohibited: 'Zakaz lub brak dostępu', onsite: 'Sprawdź na miejscu',
  public: 'Publiczne', private: 'Prywatne', accessible: 'Dla osób z niepełnosprawnościami',
  free: 'Bezpłatne', paid: 'Płatne',
  parallel: 'Równoległe', roadway: 'Na jezdni', kerb: 'Chodniki i postój na chodniku',
  bay: 'Zatoki parkingowe', roads: 'Ulice do sprawdzenia',
}

export type Filter = keyof typeof FILTERS

export function filterSpots(spots: Spot[], filter: Filter, query: string) {
  const strip = (text: string) => text.toLocaleLowerCase('pl').normalize('NFD')
    .replace(/\p{Diacritic}/gu, '').replace(/ł/g, 'l').trim()
  const search = strip(query)
  return spots.filter(spot => {
    const { legality } = spot
    const match = filter === 'all' || filter === 'roads' && (spot.kind === 'context' || spot.kind === 'sidewalk')
      || filter === 'parallel' && spot.orientation === orientations.parallel
      || filter === 'roadway' && spot.tags.parking === 'lane'
      || filter === 'kerb' && (spot.kind === 'sidewalk' || ['on_kerb', 'half_on_kerb'].includes(spot.tags.parking))
      || filter === 'bay' && ['street_side', 'layby'].includes(spot.tags.parking) || filter === legality.status || filter === legality.access
      || filter === legality.fee || filter === 'paid' && legality.canCharge || filter === 'accessible' && spot.accessible
    return match && (!search || strip(`${spot.name} ${spot.typeLabel} ${spot.orientation ?? ''} ${KINDS[spot.kind]}`).includes(search))
  })
}
