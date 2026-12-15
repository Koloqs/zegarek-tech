import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowDownUp, ArrowUpRight, Clock3, Info, LocateFixed, MapPin, ParkingCircle, RotateCw, ShieldAlert } from 'lucide-react'
import './App.css'

type Coordinates = { lat: number; lon: number }
type OsmTags = Record<string, string>
type OsmElement = {
  id: number
  type: 'node' | 'way' | 'relation'
  lat?: number
  lon?: number
  center?: Coordinates
  geometry?: Coordinates[]
  tags?: OsmTags
}
type ParkingSpot = {
  id: string
  osmType: OsmElement['type']
  osmId: number
  name: string
  kind: 'lot' | 'street'
  point: Coordinates
  geometry: Coordinates[]
  tags: OsmTags
  distance: number
  restricted: boolean
  restriction: string
  capacity: number | null
}
type Availability = { level: 'high' | 'medium' | 'low' | 'restricted'; label: string; score: number }

type LeafletIcon = object
type LeafletLayer = {
  addTo(target: LeafletMap | LeafletLayerGroup): LeafletLayer
  bindPopup(content: string): LeafletLayer
  bindTooltip(content: string, options?: { sticky?: boolean }): LeafletLayer
  on(event: string, handler: () => void): LeafletLayer
}
type LeafletLayerGroup = LeafletLayer & {
  addLayer(layer: LeafletLayer): LeafletLayerGroup
  clearLayers(): void
}
type LeafletMap = {
  setView(center: [number, number], zoom: number): LeafletMap
  flyTo(center: [number, number], zoom: number): LeafletMap
  invalidateSize(): void
  remove(): void
}
type LeafletNamespace = {
  map(element: HTMLElement, options: { center: [number, number]; zoom: number; zoomControl: boolean; scrollWheelZoom: boolean }): LeafletMap
  tileLayer(url: string, options: { attribution: string; maxZoom: number }): LeafletLayer
  layerGroup(): LeafletLayerGroup
  circle(center: [number, number], options: Record<string, string | number>): LeafletLayer
  circleMarker(center: [number, number], options: Record<string, string | number>): LeafletLayer
  polygon(points: [number, number][], options: Record<string, string | number>): LeafletLayer
  polyline(points: [number, number][], options: Record<string, string | number>): LeafletLayer
  marker(center: [number, number], options: { icon: LeafletIcon }): LeafletLayer
  divIcon(options: { className: string; html: string; iconSize: [number, number]; iconAnchor: [number, number] }): LeafletIcon
  control: { zoom(options: { position: string }): { addTo(map: LeafletMap): void } }
}

declare global {
  interface Window {
    L?: LeafletNamespace
  }
}

const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search'
const OVERPASS_URLS = [
  'https://overpass-api.de/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
]
const SEARCH_RADIUS_METERS = 500
const OSM_ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
let leafletPromise: Promise<LeafletNamespace> | null = null

function loadLeaflet(): Promise<LeafletNamespace> {
  if (window.L) return Promise.resolve(window.L)
  if (!leafletPromise) {
    leafletPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script')
      script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'
      script.async = true
      script.onload = () => window.L ? resolve(window.L) : reject(new Error('Nie udało się uruchomić biblioteki mapy.'))
      script.onerror = () => reject(new Error('Nie udało się pobrać biblioteki mapy. Sprawdź połączenie z internetem.'))
      document.head.append(script)
    })
  }
  return leafletPromise
}

function haversineDistance(a: Coordinates, b: Coordinates) {
  const radians = (degrees: number) => degrees * Math.PI / 180
  const latitudeDelta = radians(b.lat - a.lat)
  const longitudeDelta = radians(b.lon - a.lon)
  const value = Math.sin(latitudeDelta / 2) ** 2
    + Math.cos(radians(a.lat)) * Math.cos(radians(b.lat)) * Math.sin(longitudeDelta / 2) ** 2
  return 6_371_000 * 2 * Math.atan2(Math.sqrt(value), Math.sqrt(1 - value))
}

function getElementPoint(element: OsmElement): Coordinates | null {
  if (typeof element.lat === 'number' && typeof element.lon === 'number') return { lat: element.lat, lon: element.lon }
  if (element.center) return element.center
  if (!element.geometry?.length) return null
  const sum = element.geometry.reduce((total, point) => ({ lat: total.lat + point.lat, lon: total.lon + point.lon }), { lat: 0, lon: 0 })
  return { lat: sum.lat / element.geometry.length, lon: sum.lon / element.geometry.length }
}

function getAvailability(spot: ParkingSpot, date: string, time: string): Availability {
  if (spot.restricted) return { level: 'restricted', label: 'Dostęp ograniczony', score: -1 }

  const weekday = date ? new Date(`${date}T12:00:00`).getDay() : -1
  const hour = Number(time.slice(0, 2))
  const schoolRush = weekday > 0 && weekday < 6 && ((hour >= 7 && hour < 9) || (hour >= 13 && hour < 16))
  const capacityScore = spot.capacity === null
    ? spot.kind === 'lot' ? 0.65 : 0.48
    : Math.min(0.9, 0.35 + spot.capacity / 80)
  const timeAdjustment = schoolRush ? -0.18 : weekday === 0 || weekday === 6 ? 0.16 : hour >= 17 ? 0.1 : 0
  const score = Math.max(0.1, Math.min(0.92, capacityScore + timeAdjustment))
  const level = score >= 0.65 ? 'high' : score >= 0.42 ? 'medium' : 'low'
  const label = level === 'high' ? 'Większa szansa' : level === 'medium' ? 'Umiarkowana szansa' : 'Mniejsza szansa'
  return { level, label, score }
}

function getParkingSpots(elements: OsmElement[], school: Coordinates): ParkingSpot[] {
  const spots: ParkingSpot[] = []
  for (const element of elements) {
    const tags = element.tags ?? {}
    const laneKeys = ['parking:lane:both', 'parking:lane:left', 'parking:lane:right']
    const laneValue = laneKeys.map((key) => tags[key]).find(Boolean)
    const isLot = tags.amenity === 'parking'
    const isStreetParking = Boolean(laneValue) || tags.parking === 'street_side'
    if (!isLot && !isStreetParking) continue

    const point = getElementPoint(element)
    if (!point) continue
    const distance = haversineDistance(school, point)
    if (distance > SEARCH_RADIUS_METERS) continue

    const laneRestriction = laneKeys
      .map((key) => tags[`${key}:restriction`] ?? tags[key])
      .find((value) => value && /no_parking|no_stopping|prohibited|private|no$/i.test(value))
    const restriction = laneRestriction
      || (['no', 'private', 'customers', 'destination', 'permit'].includes(tags.access) ? `access=${tags.access}` : '')
      || (tags.vehicle === 'no' ? 'vehicle=no' : '')
    const restricted = Boolean(restriction)
    const capacityValue = Number(tags.capacity)
    const capacity = Number.isFinite(capacityValue) && capacityValue > 0 ? capacityValue : null
    const name = tags.name || (isLot ? 'Parking' : 'Parkowanie przyuliczne')

    spots.push({
      id: `${element.type}-${element.id}`,
      osmType: element.type,
      osmId: element.id,
      name,
      kind: isLot ? 'lot' : 'street',
      point,
      geometry: element.geometry ?? [],
      tags,
      distance,
      restricted,
      restriction,
      capacity,
    })
  }
  return spots
}

function todayValue() {
  const today = new Date()
  const localTime = new Date(today.getTime() - today.getTimezoneOffset() * 60_000)
  return localTime.toISOString().slice(0, 10)
}

async function findSchoolLocation(signal: AbortSignal): Promise<Coordinates> {
  const searches = [
    new URLSearchParams({ format: 'jsonv2', limit: '1', street: '23 Jana Długosza', postalcode: '68-200', city: 'Żary', country: 'Poland' }),
    new URLSearchParams({ format: 'jsonv2', limit: '1', q: 'Jana Długosza 23, 68-200 Żary, Poland' }),
  ]

  for (const [index, search] of searches.entries()) {
    if (index > 0) await new Promise<void>((resolve) => window.setTimeout(resolve, 1100))
    const geocodeUrl = new URL(NOMINATIM_URL)
    geocodeUrl.search = search.toString()
    const response = await fetch(geocodeUrl, { signal, headers: { 'Accept-Language': 'pl' } })
    if (!response.ok) throw new Error('Nie udało się wyszukać adresu ZSE w publicznej mapie.')
    const locations = await response.json() as Array<{ lat?: string; lon?: string }>
    const location = Array.isArray(locations) ? locations[0] : undefined
    const lat = Number(location?.lat)
    const lon = Number(location?.lon)
    if (Number.isFinite(lat) && Number.isFinite(lon)) return { lat, lon }
  }

  throw new Error('Nie udało się znaleźć adresu ul. Długosza 23 w Żarach w OpenStreetMap.')
}

async function fetchParkingElements(query: string, signal: AbortSignal): Promise<OsmElement[]> {
  let lastError = new Error('Publiczna mapa OSM chwilowo nie odpowiada.')

  for (const endpoint of OVERPASS_URLS) {
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        signal,
        headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
        body: new URLSearchParams({ data: query }),
      })
      if (!response.ok) {
        lastError = new Error('Publiczna mapa OSM chwilowo nie odpowiada.')
        continue
      }

      const data = await response.json() as { elements?: OsmElement[] }
      if (Array.isArray(data.elements)) return data.elements
      lastError = new Error('Źródło mapy zwróciło nieprawidłowe dane.')
    } catch (error) {
      if (signal.aborted) throw error
      lastError = error instanceof Error ? error : new Error('Nie udało się pobrać danych mapy.')
    }
  }

  throw lastError
}

function getMapColor(availability: Availability) {
  if (availability.level === 'restricted') return '#756b69'
  if (availability.level === 'high') return '#16845b'
  if (availability.level === 'medium') return '#d79021'
  return '#dc4e43'
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character] ?? character)
}

function App() {
  const mapElement = useRef<HTMLDivElement>(null)
  const mapRef = useRef<LeafletMap | null>(null)
  const layersRef = useRef<LeafletLayerGroup | null>(null)
  const [school, setSchool] = useState<Coordinates | null>(null)
  const [spots, setSpots] = useState<ParkingSpot[]>([])
  const [selectedDate, setSelectedDate] = useState(todayValue)
  const [selectedTime, setSelectedTime] = useState('08:00')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [mapReady, setMapReady] = useState(false)
  const [mapError, setMapError] = useState('')
  const [loadingState, setLoadingState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [errorMessage, setErrorMessage] = useState('')
  const [lastUpdated, setLastUpdated] = useState('')

  const rankedSpots = useMemo(() => spots
    .map((spot) => ({ spot, availability: getAvailability(spot, selectedDate, selectedTime) }))
    .sort((a, b) => b.availability.score - a.availability.score || a.spot.distance - b.spot.distance), [spots, selectedDate, selectedTime])

  useEffect(() => {
    let active = true
    const controller = new AbortController()

    async function loadParkingData() {
      try {
        const schoolPoint = await findSchoolLocation(controller.signal)
        if (!active) return
        setSchool(schoolPoint)

        const query = `[out:json][timeout:25];(nwr(around:550,${schoolPoint.lat},${schoolPoint.lon})["amenity"="parking"];nwr(around:550,${schoolPoint.lat},${schoolPoint.lon})["parking"="street_side"];way(around:550,${schoolPoint.lat},${schoolPoint.lon})["parking:lane:both"~"."];way(around:550,${schoolPoint.lat},${schoolPoint.lon})["parking:lane:left"~"."];way(around:550,${schoolPoint.lat},${schoolPoint.lon})["parking:lane:right"~"."];);out tags center geom;`
        const parkingElements = await fetchParkingElements(query, controller.signal)
        if (!active) return
        setSpots(getParkingSpots(parkingElements, schoolPoint))
        setLastUpdated(new Intl.DateTimeFormat('pl-PL', { hour: '2-digit', minute: '2-digit' }).format(new Date()))
        setLoadingState('ready')
      } catch (error) {
        if (!active || (error instanceof DOMException && error.name === 'AbortError')) return
        setErrorMessage(error instanceof Error ? error.message : 'Nie udało się pobrać danych mapy.')
        setLoadingState('error')
      }
    }

    void loadParkingData()
    return () => {
      active = false
      controller.abort()
    }
  }, [])

  useEffect(() => {
    if (!school || !mapElement.current) return
    const schoolPoint = school
    let active = true
    let map: LeafletMap | null = null
    let timer = 0
    async function initializeMap() {
      const L = await loadLeaflet()
      if (!active || !mapElement.current) return
      map = L.map(mapElement.current, { center: [schoolPoint.lat, schoolPoint.lon], zoom: 16, zoomControl: false, scrollWheelZoom: false })
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: OSM_ATTRIBUTION, maxZoom: 19 }).addTo(map)
      L.control.zoom({ position: 'topright' }).addTo(map)
      L.circle([schoolPoint.lat, schoolPoint.lon], { radius: SEARCH_RADIUS_METERS, color: '#ef704f', weight: 2, opacity: 0.9, fillColor: '#ef704f', fillOpacity: 0.06, dashArray: '7 6' }).addTo(map)
      L.marker([schoolPoint.lat, schoolPoint.lon], {
        icon: L.divIcon({ className: 'school-pin', html: '<span>ZSE</span>', iconSize: [42, 32], iconAnchor: [21, 16] }),
      }).bindTooltip('ZSE Żary · ul. Jana Długosza 23').addTo(map)
      mapRef.current = map
      layersRef.current = L.layerGroup().addTo(map) as LeafletLayerGroup
      setMapReady(true)
      timer = window.setTimeout(() => map?.invalidateSize(), 100)
    }
    void initializeMap().catch((error: unknown) => {
      if (!active) return
      setMapError(error instanceof Error ? error.message : 'Nie udało się uruchomić mapy.')
    })
    return () => {
      active = false
      window.clearTimeout(timer)
      map?.remove()
      mapRef.current = null
      layersRef.current = null
      setMapReady(false)
    }
  }, [school])

  useEffect(() => {
    const L = window.L
    const group = layersRef.current
    if (!L || !group || !mapReady) return
    group.clearLayers()

    for (const { spot, availability } of rankedSpots) {
      const color = getMapColor(availability)
      const points = spot.geometry.map((point) => [point.lat, point.lon] as [number, number])
      if (points.length >= 3 && spot.kind === 'lot') {
        const area = L.polygon(points, { color, weight: 2, opacity: 0.9, fillColor: color, fillOpacity: 0.28 })
        area.bindPopup(`${escapeHtml(spot.name)} · ${availability.label}`).addTo(group)
      } else if (points.length >= 2 && spot.kind === 'street') {
        const road = L.polyline(points, { color, weight: 7, opacity: 0.68, lineCap: 'round', lineJoin: 'round' })
        road.bindPopup(`${escapeHtml(spot.name)} · ${availability.label}`).addTo(group)
      }
      L.circleMarker([spot.point.lat, spot.point.lon], {
        radius: selectedId === spot.id ? 10 : 7,
        color: '#fff',
        weight: 2,
        fillColor: color,
        fillOpacity: 1,
      }).bindPopup(`${escapeHtml(spot.name)} · ${availability.label}`).addTo(group)
    }
  }, [rankedSpots, selectedId, school, mapReady])

  function focusSpot(spot: ParkingSpot) {
    setSelectedId(spot.id)
    mapRef.current?.flyTo([spot.point.lat, spot.point.lon], 17)
  }

  const availableCount = rankedSpots.filter(({ availability }) => availability.level !== 'restricted').length
  const arrivalDateLabel = selectedDate
    ? new Intl.DateTimeFormat('pl-PL', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(`${selectedDate}T12:00:00`))
    : 'bez wybranego dnia'
  const mapErrorLabel = errorMessage || mapError

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="zegarek.tech — strona główna"><span className="brand-icon"><Clock3 size={17} /></span><span>zegarek<span className="brand-dot">.</span>tech</span></a>
        <nav className="topbar-nav" aria-label="Nawigacja"><a href="#mapa">Mapa</a><a href="#jak-czytac">Jak czytać</a></nav>
        <span className="area-pill"><MapPin size={14} /> ŻARY · DŁUGOSZA</span>
      </header>

      <section className="intro" aria-labelledby="page-title">
        <div className="intro-copy">
          <p className="eyebrow"><span className="live-dot" /> Mapa parkingów · promień 500 m</p>
          <h1 id="page-title">Znajdź miejsce.<br /><em>Oszczędź czas.</em></h1>
          <p className="intro-lead">Parkingi i oznaczone miejsca przyuliczne w pobliżu ZSE w Żarach. Wybierz godzinę, żeby porównać orientacyjną szansę na wolne miejsce.</p>
        </div>
        <div className="intro-card">
          <div className="intro-card-icon"><LocateFixed size={20} /></div>
          <div><span>Punkt odniesienia</span><strong>ZSE Żary</strong><small>ul. Jana Długosza 23</small></div>
          <span className="radius-badge">500 m</span>
        </div>
      </section>

      <section className="map-section" id="mapa" aria-labelledby="map-title">
        <div className="section-heading">
          <div><p className="section-kicker">ROZEJRZYJ SIĘ PRZED PRZYJAZDEM</p><h2 id="map-title">Mapa okolicy</h2></div>
          <a className="osm-link" href="https://www.openstreetmap.org/search?query=Zesp%C3%B3%C5%82%20Szk%C3%B3%C5%82%20Ekonomicznych%20%C5%BBary" target="_blank" rel="noreferrer">Otwórz OpenStreetMap <ArrowUpRight size={16} /></a>
        </div>

        <div className="map-toolbar">
          <label className="filter-field"><span>Dzień przyjazdu</span><input aria-label="Dzień przyjazdu" type="date" min={todayValue()} value={selectedDate} onChange={(event) => setSelectedDate(event.target.value)} /></label>
          <label className="filter-field"><span>Godzina</span><select aria-label="Godzina przyjazdu" value={selectedTime} onChange={(event) => setSelectedTime(event.target.value)}>{Array.from({ length: 19 }, (_, index) => `${String(index + 5).padStart(2, '0')}:00`).map((time) => <option key={time} value={time}>{time}</option>)}</select></label>
          <div className="toolbar-note"><Clock3 size={16} /><span>Szacunek dla {selectedTime} · {arrivalDateLabel}</span></div>
        </div>

        <div className="map-layout">
          <div className="map-frame">
            {(loadingState === 'error' || mapError) && <div className="map-message map-error"><ShieldAlert size={25} /><strong>Nie udało się załadować mapy</strong><span>{mapErrorLabel}</span><button type="button" onClick={() => window.location.reload()}><RotateCw size={16} /> Spróbuj ponownie</button></div>}
            {!mapError && loadingState === 'loading' && <div className="map-message"><span className="loading-spinner" /><strong>Wczytuję okolicę ZSE Żary…</strong><span>Łączę adres szkoły z publiczną mapą OpenStreetMap.</span></div>}
            {!mapError && loadingState === 'ready' && !mapReady && <div className="map-message"><span className="loading-spinner" /><strong>Wczytuję okolicę ZSE Żary…</strong><span>Łączę adres szkoły z publiczną mapą OpenStreetMap.</span></div>}
            {loadingState === 'ready' && !availableCount && <div className="map-empty-hint"><Info size={15} /> W tym promieniu OSM nie ma oznaczonych ogólnodostępnych miejsc parkingowych.</div>}
            <div className="leaflet-map" ref={mapElement} aria-label="Interaktywna mapa parkingów w promieniu 500 metrów od ZSE w Żarach" />
            {loadingState === 'ready' && <div className="map-legend"><span><i className="legend-dot high" /> Większa</span><span><i className="legend-dot medium" /> Umiarkowana</span><span><i className="legend-dot low" /> Mniejsza</span><span><i className="legend-dot restricted" /> Ograniczony dostęp</span></div>}
          </div>

          <aside className="parking-panel" aria-label="Lista miejsc parkingowych">
            <div className="panel-heading"><div><p className="section-kicker">W ZASIĘGU MAPY</p><h3>Miejsca w pobliżu</h3></div><span className="spot-count">{loadingState === 'ready' ? availableCount : '—'}</span></div>
            <p className="panel-subtitle">{loadingState === 'ready' ? `Dane OpenStreetMap · aktualizacja ${lastUpdated}` : 'Odczyt publicznych danych mapy'}</p>
            <div className="spot-list" aria-live="polite">
              {loadingState === 'loading' && <p className="list-placeholder">Szukam oznaczonych miejsc parkingowych…</p>}
              {loadingState === 'error' && <p className="list-placeholder">Lista miejsc będzie dostępna po połączeniu z mapą.</p>}
              {loadingState === 'ready' && rankedSpots.length === 0 && <p className="list-placeholder">Brak oznaczonych miejsc w promieniu 500 m. Sprawdź znaki na miejscu — mapa może być niepełna.</p>}
              {rankedSpots.map(({ spot, availability }, index) => (
                <button className={`spot-card ${selectedId === spot.id ? 'is-selected' : ''}`} key={spot.id} type="button" onClick={() => focusSpot(spot)}>
                  <span className={`spot-icon ${availability.level}`}><ParkingCircle size={19} /></span>
                  <span className="spot-copy"><span className="spot-title">{index + 1}. {spot.name}</span><span className="spot-meta">{availability.level === 'restricted' ? `Dostęp: ${spot.restriction} wg OSM` : `${spot.kind === 'lot' ? 'Parking' : 'Miejsce przyuliczne'} · ${Math.round(spot.distance / 10) * 10} m od ZSE${spot.capacity ? ` · ${spot.capacity} miejsc` : ''}`}</span><span className={`chance-label ${availability.level}`}>{availability.label}</span></span>
                  <ArrowDownUp className="spot-arrow" size={15} />
                </button>
              ))}
            </div>
            <div className="panel-disclaimer"><Info size={15} /><span>Kolory pokazują wyłącznie szacunek, nie bieżącą zajętość. Brak danych o wolnych miejscach w czasie rzeczywistym.</span></div>
          </aside>
        </div>
        <div className="map-caption"><span><MapPin size={14} /> Okrągły obrys wskazuje 500 m od szkoły.</span><span>Źródło danych parkingowych: OpenStreetMap · <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">licencja ODbL</a></span></div>
      </section>

      <section className="guidance-section" id="jak-czytac" aria-labelledby="guidance-title">
        <div className="guidance-intro"><p className="section-kicker">WAŻNE PRZED ZAPARKOWANIEM</p><h2 id="guidance-title">Mapa pomaga.<br /><em>Znaki decydują.</em></h2></div>
        <div className="guidance-copy"><p>Pokazujemy wyłącznie parkingi i miejsca przyuliczne oznaczone w OpenStreetMap. Baza może być niepełna albo nieaktualna — sprawdź oznakowanie oraz zasady postoju bezpośrednio na miejscu.</p><p>Nie oznaczamy chodników jako miejsc parkingowych: sama szerokość chodnika na mapie nie potwierdza, że postój jest dozwolony. Prognoza szansy jest orientacyjna, oparta na typie i podanej pojemności parkingu oraz wybranej porze; nie korzysta z pomiaru zajętości.</p></div>
      </section>

      <footer className="site-footer"><a className="footer-brand" href="/">zegarek<span>.</span>tech</a><span>Mapa orientacyjna dla Żar · ul. Jana Długosza</span><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors</a></footer>
    </main>
  )
}

export default App
