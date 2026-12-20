import { SCHOOL, RADIUS, PARKING_TYPES } from './config.ts'

const scope = `(around:${RADIUS + 200},${SCHOOL.lat},${SCHOOL.lon})`
export const STREET_SURVEY_RADIUS = 200
const nearSchool = `(around:${STREET_SURVEY_RADIUS + 80},${SCHOOL.lat},${SCHOOL.lon})`
const parkingTypes = Object.keys(PARKING_TYPES).join('|')
export const STREET_HIGHWAYS = 'residential|unclassified|tertiary|secondary|primary|living_street'
const roadKeys = '^(parking:(left|right|both)(:.*)?|parking:(lane|condition|orientation|restriction|conditional)(:.*)?)$'

// Membership output brings the actual outline of multipolygons and parking sites,
// including members outside the search area. The set union deduplicates results.
export const QUERY = `[out:json][timeout:20];
is_in(${SCHOOL.lat},${SCHOOL.lon})->.containing;
(
  nwr${scope}["amenity"~"^(parking|parking_space)$"];
  nwr${scope}["parking"~"^(${parkingTypes})$"];
  nwr${scope}["parking_space"][!"highway"];
  rel${scope}["site"="parking"];
  way${scope}["highway"][~"${roadKeys}"~"."];
  way${scope}["highway"]["parking"~"^(no|no_parking|no_stopping|yes|separate)$"];
  way(pivot.containing)["amenity"~"^(parking|parking_space)$"];
  rel(pivot.containing)["amenity"~"^(parking|parking_space)$"];
  way(pivot.containing)["parking"~"^(${parkingTypes})$"];
  rel(pivot.containing)["parking"~"^(${parkingTypes})$"];
  way${scope}["name"]["highway"~"^(${STREET_HIGHWAYS})$"][~"^oneway(:(motorcar|motor_vehicle|vehicle))?$"~"^(yes|1|true|-1|reverse)$"];
  way${scope}["name"]["highway"~"^(${STREET_HIGHWAYS})$"][~"^sidewalk(:(left|right|both))?$"~"^(yes|both|left|right|separate)$"];
  way${nearSchool}["name"]["highway"~"^(${STREET_HIGHWAYS})$"];
  way${nearSchool}["highway"="footway"]["footway"="sidewalk"];
)->.parking;
rel.parking->.relations;
(.parking; .relations >>;);
out meta geom;`

export type Snapshot = { fetchedAt: string; osmBase: string; elements: unknown[] }
export const OSM_ENDPOINTS = [
  'https://ovp.dresel.systems/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
  'https://overpass-api.de/api/interpreter',
]

export function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function validDate(value: unknown): value is string {
  return typeof value === 'string' && Number.isFinite(Date.parse(value))
}

export function isSnapshot(value: unknown): value is Snapshot {
  return record(value) && validDate(value.fetchedAt) && validDate(value.osmBase)
    && Array.isArray(value.elements) && value.elements.every(validElement)
}

function validElement(value: unknown) {
  return record(value) && ['node', 'way', 'relation'].some(type => value.type === type)
    && typeof value.id === 'number' && Number.isSafeInteger(value.id) && value.id > 0
}

export function parseOverpass(value: unknown, now = new Date()): Snapshot {
  if (!record(value) || 'remark' in value || !record(value.osm3s)) {
    throw new Error('Overpass zwrócił niekompletną odpowiedź')
  }
  const snapshot = { fetchedAt: now.toISOString(), osmBase: value.osm3s.timestamp_osm_base, elements: value.elements }
  if (!isSnapshot(snapshot)) throw new Error('Nieprawidłowy format danych Overpass')
  snapshot.elements = snapshot.elements.map(element => {
    const { type, id, tags, timestamp, lat, lon, geometry, members } = element as Record<string, unknown>
    return { type, id, tags, timestamp, lat, lon, geometry, members }
  })
  return snapshot
}

function retryDelay(value: string | null, now: number) {
  if (!value) return 1200
  const seconds = Number(value)
  const wait = Number.isFinite(seconds) ? seconds * 1000 : Date.parse(value) - now
  return Number.isFinite(wait) ? Math.max(1200, wait) : 1200
}

export async function fetchOverpass({
  signal,
  fetcher = fetch,
  pause = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms)),
  endpoints = OSM_ENDPOINTS,
}: { signal: AbortSignal; fetcher?: typeof fetch; pause?: (ms: number) => Promise<void>; endpoints?: string[] }) {
  const failures: string[] = []
  for (const endpoint of endpoints) {
    for (let attempt = 0; attempt < 2; attempt++) {
      signal.throwIfAborted()
      let delay = 1200
      try {
        const response = await fetcher(endpoint, {
          method: 'POST',
          signal: AbortSignal.any([signal, AbortSignal.timeout(24_000)]),
          body: new URLSearchParams({ data: QUERY }),
          headers: { 'User-Agent': 'zegarek.tech parking snapshot (https://zegarek.tech/)' },
        })
        if (response.ok) return parseOverpass(await response.json())
        failures.push(`${new URL(endpoint).hostname} HTTP ${response.status}`)
        if (response.status !== 429 && response.status < 500) break
        delay = retryDelay(response.headers.get('Retry-After'), Date.now())
      } catch (error) {
        signal.throwIfAborted()
        failures.push(error instanceof Error ? error.message : String(error))
      }
      // A server asking for a longer cooldown is left alone until the next run.
      if (attempt || delay > 5000) break
      await pause(delay)
    }
  }
  throw new Error(failures.join(' | ') || 'Brak dostępnych instancji Overpass')
}
