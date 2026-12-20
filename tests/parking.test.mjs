import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { SCHOOL } from '../src/parking/config.ts'
import { clipLinesToRadius, locateGeometry, radiusBounds, radiusOutline, readGeometry } from '../src/parking/geometry.ts'
import { buildCatalog, filterSpots } from '../src/parking/catalog.ts'
import { classify } from '../src/parking/legality.ts'
import { fetchOverpass, isSnapshot, parseOverpass, QUERY } from '../src/parking/overpass.ts'
import { wroclawskaObservations } from '../src/parking/wroclawska-observations.ts'

const [westSouth, eastNorth] = radiusBounds()
const xy = (x, y) => ({
  lat: SCHOOL.lat + y * (SCHOOL.lat - westSouth.lat) / 500,
  lon: SCHOOL.lon + x * (eastNorth.lon - SCHOOL.lon) / 500,
})
const node = (id, x, y, tags = { amenity: 'parking' }) => ({ id, type: 'node', ...xy(x, y), tags })
const way = (id, tags, coords) => ({ id, type: 'way', tags, geometry: coords.map(point => point && xy(...point)) })
const box = (x1, y1, x2, y2) => [[x1, y1], [x2, y1], [x2, y2], [x1, y2], [x1, y1]]
const lot = { amenity: 'parking' }
const geo = (points = [], lines = [], areas = []) => ({ points, lines, areas, incomplete: false })

test('punkt i obrys 500 m używają lokalnej skali WGS84', () => {
  for (const point of radiusOutline()) assert.ok(Math.abs(locateGeometry(geo([point])).distance - 500) < 0.00001)
  assert.equal(locateGeometry(geo([xy(500, 0)])).qualifies, true)
  assert.equal(locateGeometry(geo([xy(500.1, 0)])).qualifies, false)
  assert.ok(eastNorth.lat - SCHOOL.lat > 0.0044 && eastNorth.lat - SCHOOL.lat < 0.0046)
  assert.ok(eastNorth.lon - SCHOOL.lon > 0.0071 && eastNorth.lon - SCHOOL.lon < 0.0073)
})

test('filtr zachowuje linię i parking przecinające okrąg oraz parking obejmujący szkołę', () => {
  const elements = [
    node(1, 505, 0),
    way(2, { highway: 'residential', 'parking:left': 'lane' }, [[-510, 100], [510, 100]]),
    way(3, lot, box(490, -50, 900, 50)),
    way(4, lot, box(-600, -600, 600, 600)),
  ]
  const { spots } = buildCatalog(elements)
  assert.deepEqual(spots.map(spot => spot.id), ['way/4', 'way/2:left', 'way/3'])
  assert.deepEqual(spots.map(spot => Math.round(spot.distance)), [0, 100, 490])
  assert.ok(spots.every(spot => spot.crossesBoundary))
  assert.equal(spots[2].geometry.areas[0].outer.length, 5)
})

test('multipoligon składa odwrócone fragmenty, zachowuje oddzielne obszary i respektuje otwory', () => {
  const parts = [
    way(11, {}, [[-700, -700], [700, -700], [700, 700]]),
    way(12, {}, [[-700, -700], [-700, 700], [700, 700]]),
    way(13, {}, box(-510, -510, 510, 510)),
    way(14, {}, box(810, 810, 850, 850)),
  ]
  const relation = {
    type: 'relation', id: 20, tags: { type: 'multipolygon', amenity: 'parking' },
    members: parts.map(part => ({ type: 'way', ref: part.id, role: part.id === 13 ? 'inner' : 'outer' })),
  }
  const geometry = readGeometry(relation, new Map(parts.map(part => [`way/${part.id}`, part])))
  assert.equal(geometry.areas.length, 2)
  assert.equal(geometry.areas.reduce((count, area) => count + area.holes.length, 0), 1)
  assert.equal(locateGeometry(geometry).qualifies, false)
  assert.equal(buildCatalog([relation, ...parts]).spots.length, 0)
})

test('brakujące wierzchołki pozostają rozdzielone; otwarta geometria relacji nie tworzy poligonu', () => {
  const open = way(10, lot, [[-40, 0], [-20, 0], null, [20, 0], [40, 0]])
  const outer = way(11, {}, [[0, 10], [10, 10], [10, 20]])
  const relation = { type: 'relation', id: 12, tags: { type: 'multipolygon', ...lot },
    members: [{ type: 'way', ref: 11, role: 'outer', geometry: outer.geometry }] }
  const unknown = { id: 13, type: 'way', tags: lot }
  const { spots, withoutGeometry } = buildCatalog([open, relation, unknown])
  const fragment = spots.find(item => item.osm.id === 10)
  assert.equal(fragment.geometry.lines.length, 2)
  assert.equal(fragment.legality.status, 'onsite')
  assert.equal(spots.find(item => item.osm.id === 12).geometry.areas.length, 0)
  assert.equal(withoutGeometry, 1)
})

test('parking site wykorzystuje członków, zachowuje stanowiska i pomija wjazd', () => {
  const first = node(41, 10, 10, { amenity: 'parking_space' })
  const second = node(42, 20, 10, { amenity: 'parking_space' })
  const entrance = node(43, 0, 0, { amenity: 'parking_entrance' })
  const site = { type: 'relation', id: 44, tags: { type: 'site', site: 'parking' },
    members: [first, second, entrance].map(item => ({ type: 'node', ref: item.id, role: '' })) }
  const { spots } = buildCatalog([site, first, second, entrance])
  assert.equal(spots.length, 3)
  assert.equal(spots.find(item => item.kind === 'site').geometry.points.length, 2)
  assert.equal(spots.filter(item => item.kind === 'space').length, 2)
})

test('deduplikacja powtórzonych ID i identycznego POI parkingu zachowuje osobne stanowiska', () => {
  const named = { ...lot, name: 'Łąka' }
  const { spots } = buildCatalog([
    node(1, 0, 0, named), node(1, 0, 0, named), way(1, named, box(-20, -20, 20, 20)),
    node(2, 1, 0, { amenity: 'parking_space' }), node(3, 1, 0, { amenity: 'parking_space' }),
  ])
  assert.deepEqual(spots.map(spot => spot.id), ['way/1', 'node/2', 'node/3'])
})

test('nowe i starsze tagi z rozróżnieniem stron, zakazów i geometrii referencyjnej drogi', () => {
  const line = [[20, 0], [40, 0]]
  const { spots } = buildCatalog([
    way(1, { highway: 'residential', 'parking:both': 'lane', 'parking:right': 'no', 'parking:left:orientation': 'diagonal' }, line),
    way(2, { highway: 'residential', 'parking:lane:both': 'parallel', 'parking:condition:right': 'residents',
      'parking:condition:right:time_interval': 'Mo-Fr 8:00-17:00', 'parking:lane:left': 'separate' }, line),
    way(3, { highway: 'service', service: 'parking_aisle' }, line),
    way(4, { highway: 'residential', 'parking:both': 'separate' }, line),
  ])
  assert.equal(spots.length, 3)
  assert.equal(spots.find(spot => spot.id === 'way/1:left').orientation, 'ukośne')
  assert.equal(spots.find(spot => spot.id === 'way/1:right').legality.status, 'prohibited')
  assert.match(spots.find(spot => spot.id === 'way/2:right').legality.conditions.join(' '), /Mo-Fr/)
  assert.ok(spots.every(spot => spot.geometry.lines.length === 1))
})

test('legalność, dostęp, opłata i ograniczenia są osobnymi ustaleniami', () => {
  const get = (tags = {}, parking = '', reserved = false) => classify(tags, parking, reserved, false)
  assert.equal(get().status, 'unverified')
  assert.equal(get({ access: 'yes', fee: 'no' }).status, 'unverified')
  assert.equal(get().fee, 'unknown')
  assert.equal(get({ access: 'private' }).status, 'prohibited')
  assert.equal(get({ opening_hours: 'Mo-Fr 07:00-16:00', maxstay: '30 minutes' }).status, 'conditional')
  assert.equal(get({ motorcar: 'yes', access: 'private' }).access, 'public')
  assert.equal(get({ 'access:conditional': 'customers @ (Mo-Fr 07:00-16:00)', access: 'no' }).status, 'conditional')
  assert.equal(get({ 'fee:conditional': 'yes @ (Mo-Fr 08:00-17:00)', fee: 'no' }).fee, 'conditional')
  assert.equal(get({}, 'half_on_kerb').status, 'onsite')
  assert.equal(get({}, '', true).status, 'conditional')
  assert.equal(get({ restriction: 'no_stopping' }).status, 'prohibited')
  assert.equal(get({ restriction: 'no_stopping', 'fee:conditional': 'yes @ (Mo-Fr 8:00-17:00)' }).status, 'prohibited')
})

test('potwierdzenie wymaga aktualnego dopasowanego źródła', () => {
  const official = { status: 'confirmed', label: 'Dokument testowy', url: 'https://example.com/', reason: 'Weryfikacja',
    checkedAt: '2025-01-01', validUntil: '2025-06-01', fee: 'free', access: 'public' }
  assert.equal(classify({}, 'surface', false, false, official, Date.parse('2025-02-01')).basis, 'verified')
  assert.equal(classify({}, 'surface', false, false, official, Date.parse('2025-08-01')).status, 'onsite')
})

test('wszystkie kategorie domyślnie widoczne, filtry opłat pomijają nieznane wartości', () => {
  const { spots } = buildCatalog([
    node(1, 10, 0, { ...lot, fee: 'no', access: 'yes', name: 'Łąka' }),
    node(2, 20, 0, { ...lot, fee: 'yes' }),
    node(3, 30, 0, { ...lot, access: 'private' }),
    node(4, 40, 0, { amenity: 'parking_space', parking_space: 'disabled' }),
    node(5, 50, 0),
    node(6, 60, 0, { ...lot, parking: 'on_kerb' }),
  ])
  assert.equal(filterSpots(spots, 'all', '').length, 6)
  assert.equal(filterSpots(spots, 'confirmed', '').length, 0)
  assert.deepEqual(filterSpots(spots, 'free', 'laka').map(spot => spot.id), ['node/1'])
  assert.deepEqual(filterSpots(spots, 'paid', '').map(spot => spot.id), ['node/2'])
  assert.deepEqual(filterSpots(spots, 'private', '').map(spot => spot.id), ['node/3'])
  assert.deepEqual(filterSpots(spots, 'accessible', '').map(spot => spot.id), ['node/4'])
  assert.deepEqual(filterSpots(spots, 'onsite', '').map(spot => spot.id), ['node/6'])
})

const base = { elements: [node(1, 0, 0)], osm3s: { timestamp_osm_base: '2026-03-01T10:00:00Z' } }

test('odrzucone odpowiedzi częściowe, błędna struktura i niedokończone wykonanie zapytania', () => {
  assert.throws(() => parseOverpass({ ...base, remark: 'timeout' }))
  assert.throws(() => parseOverpass({ ...base, elements: [{ id: '1' }] }))
  assert.throws(() => parseOverpass({ elements: [] }))
  assert.ok(isSnapshot(parseOverpass(base)))
  assert.equal(parseOverpass({ ...base, elements: [] }).elements.length, 0)
})

test('429 z Retry-After, 5xx i przełączenie źródła', async () => {
  const calls = []
  const waits = []
  const statuses = [429, 503, 200]
  const result = await fetchOverpass({
    endpoints: ['https://source.example/', 'https://mirror.example/'], signal: new AbortController().signal,
    pause: async delay => { waits.push(delay) },
    fetcher: async (url, opts) => {
      calls.push(url)
      assert.equal(opts.body.get('data'), QUERY)
      const status = statuses.shift()
      return new Response(JSON.stringify(base), { status, headers: { 'Retry-After': '2' } })
    },
  })
  assert.deepEqual(calls, ['https://source.example/', 'https://source.example/', 'https://mirror.example/'])
  assert.deepEqual(waits, [2000])
  assert.equal(result.elements.length, 1)
})

test('długie Retry-After i anulowanie żądania', async () => {
  let count = 0
  const options = {
    endpoints: ['https://source.example/', 'https://mirror.example/'],
    pause: async () => assert.fail('powinno zmienić źródło bez krótkiej próby'),
    fetcher: async () => ++count === 1 ? new Response('', { status: 429, headers: { 'Retry-After': '120' } })
      : new Response(JSON.stringify(base)),
  }
  await fetchOverpass({ ...options, signal: new AbortController().signal })
  assert.equal(count, 2)
  await assert.rejects(fetchOverpass({ ...options, signal: AbortSignal.abort() }), { name: 'AbortError' })
  assert.equal(count, 2)
})

test('produkcyjny zrzut zawiera rzeczywiste parkingi i stanowiska w badanym promieniu', async () => {
  const data = JSON.parse(await readFile(new URL('../public/parking-data.json', import.meta.url), 'utf8'))
  assert.ok(isSnapshot(data))
  const { spots } = buildCatalog(data.elements)
  assert.ok(spots.some(spot => spot.kind === 'space'))
  assert.ok(spots.some(spot => spot.legality.status === 'unverified'))
  assert.ok(spots.every(spot => spot.distance <= 500.000001))
})

test('udokumentowane zasady obejmują tylko sprawdzone obiekty i wersje OSM', () => {
  const now = Date.parse('2026-12-20T14:00:00Z')
  const ids = ['way/1370923183', 'way/229337516']
  const chosen = [
    { ...way(1370923183, lot, box(10, 0, 20, 10)), timestamp: '2025-03-24T16:44:48Z' },
    { ...way(229337516, lot, box(30, 0, 40, 10)), timestamp: '2026-08-18T17:09:00Z' },
  ]
  const verified = buildCatalog(chosen, now).spots
  for (const spot of verified) {
    assert.equal(spot.legality.status, 'conditional')
    assert.equal(spot.legality.basis, 'verified')
    assert.ok(spot.legality.verification.sources.length)
  }
  assert.deepEqual(filterSpots(verified, 'free', 'jankow').map(spot => spot.id), ids.slice(0, 1))
  assert.deepEqual(filterSpots(verified, 'paid', 'kaczy rynek').map(spot => spot.id), ids.slice(1))
  const changed = chosen.map(element => ({ ...element, timestamp: '2026-12-20T14:00:01Z' }))
  assert.ok(buildCatalog(changed, now).spots.every(spot => spot.legality.status === 'unverified'))
  assert.ok(buildCatalog(chosen, Date.parse('2027-06-22')).spots.every(spot => spot.legality.status === 'onsite'))
})

test('kierunek jazdy i chodnik trafiają do widoku ulic bez dodawania miejsc postojowych', () => {
  const line = [[250, 0], [270, 0]]
  const { spots, roads } = buildCatalog([
    way(91, { name: 'Ratuszowa', highway: 'residential', oneway: '-1', 'sidewalk:right': 'yes' }, line),
    way(92, { name: 'Rynek', highway: 'pedestrian', oneway: 'yes' }, line),
    way(93, { name: 'Druga', highway: 'residential', oneway: 'yes', 'oneway:motorcar': 'no' }, line),
    way(94, { name: 'Rondo', highway: 'residential', oneway: 'yes', junction: 'roundabout' }, line),
    way(95, { name: 'Bez tagu', highway: 'residential' }, line),
  ])
  assert.equal(spots.length, 0)
  assert.deepEqual(filterSpots(roads, 'roads', 'ratuszowa').map(road => road.id), ['way/91:context'])
  assert.equal(roads.length, 1)
  assert.equal(roads[0].oneWay, true)
  assert.equal(roads[0].sidewalk, 'Po lewej stronie')
  assert.equal(roads[0].legality.status, 'onsite')
})

test('starsze położenie zatoki i orientacja działają w filtrach, a strony odpowiadają kierunkowi jazdy', () => {
  const line = [[20, 0], [40, 0]]
  const { spots } = buildCatalog([
    way(96, { name: 'Wrocławska', highway: 'residential', oneway: '-1', 'parking:lane:right:parallel': 'half_on_kerb' }, line),
    way(97, { highway: 'residential', 'parking:lane:both:parallel': 'on_street' }, line),
    way(98, { highway: 'residential', 'parking:lane:left': 'no', 'parking:lane:left:parallel': 'on_street' }, line),
  ])
  assert.deepEqual(filterSpots(spots, 'kerb', '').map(spot => spot.id), ['way/96:right'])
  assert.deepEqual(filterSpots(spots, 'roadway', '').map(spot => spot.id), ['way/97:both'])
  assert.equal(filterSpots(spots, 'parallel', 'wroclawska')[0].trafficSide, 'left')
  assert.equal(spots.find(spot => spot.id === 'way/96:right').legality.status, 'onsite')
  assert.equal(spots.find(spot => spot.id === 'way/98:left').legality.status, 'prohibited')
})

test('orientacja z ortofotomapy dotyczy tylko sprawdzonego obrysu i nie zmienia legalności', () => {
  const bay = way(1535211645, { ...lot, parking: 'street_side' }, box(10, 0, 20, 10))
  const correct = { ...bay, timestamp: '2026-07-04T14:50:25Z' }
  const updated = { ...bay, timestamp: '2026-08-01T00:00:00Z' }
  const before = filterSpots(buildCatalog([correct]).spots, 'parallel', 'wroclawska')
  assert.equal(before.length, 1)
  assert.equal(before[0].legality.status, 'unverified')
  assert.ok(before[0].observation.url.startsWith('https://mapy.geoportal.gov.pl/'))
  assert.equal(filterSpots(buildCatalog([updated]).spots, 'parallel', '').length, 0)
})

test('przegląd pokazuje najbliższe nieopisane jezdnie i chodniki jako kontekst, a tunel jako zakaz', () => {
  const { spots, roads } = buildCatalog([
    way(101, { highway: 'tertiary', name: 'Jana Długosza' }, [[120, 0], [280, 0]]),
    way(102, { highway: 'footway', footway: 'sidewalk', width: '2' }, [[-250, 5], [250, 5]]),
    way(103, { highway: 'tertiary', name: 'Wincentego Witosa', oneway: 'yes', tunnel: 'yes' }, [[40, 20], [90, 20]]),
  ])
  assert.equal(spots.length, 0)
  assert.equal(roads.length, 3)
  const sidewalk = roads.find(road => road.kind === 'sidewalk')
  assert.equal(sidewalk.legality.status, 'onsite')
  assert.equal(sidewalk.sidewalkWidth, '2')
  const frontage = roads.find(road => road.name === 'Jana Długosza')
  assert.deepEqual(frontage.geometry.lines[0].at(-1), xy(200, 0))
  assert.equal(roads.find(road => road.name === 'Wincentego Witosa').legality.status, 'prohibited')
})

test('przycinanie zachowuje odcinek przecinający okrąg z obu stron i rozdziela wyjścia', () => {
  const [whole] = clipLinesToRadius([[xy(-300, 0), xy(300, 0)]], 200)
  assert.deepEqual(whole, [xy(-200, 0), xy(200, 0)])
  assert.equal(clipLinesToRadius([[xy(0, 0), xy(250, 0), xy(0, 100)]], 200).length, 2)
})

test('zatoczka i chodniki przy banku mają własne źródło, filtry i status do sprawdzenia', () => {
  const { spots, sidewalkReviews } = buildCatalog([], Date.now(), wroclawskaObservations)
  const bays = filterSpots(spots, 'bay', 'wroclawska 21')
  assert.equal(bays.length, 1)
  assert.equal(bays[0].orientation, 'równoległe')
  assert.equal(bays[0].legality.access, 'unknown')
  assert.equal(bays[0].legality.fee, 'unknown')
  assert.equal(bays[0].osm, undefined)
  assert.equal(filterSpots(spots, 'kerb', '').length, 0)
  assert.equal(filterSpots(sidewalkReviews, 'kerb', 'wroclawska').length, 2)
  for (const spot of [...bays, ...sidewalkReviews]) {
    assert.ok(spot.distance > 100 && spot.distance < 150)
    assert.equal(spot.legality.status, 'onsite')
    assert.ok(spot.local.url.startsWith('https://mapy.geoportal.gov.pl/'))
  }
})
