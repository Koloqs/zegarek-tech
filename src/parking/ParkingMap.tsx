import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { LocateFixed, Minus, Plus } from 'lucide-react'
import { OSM_COPYRIGHT, SCHOOL } from './config.ts'
import { radiusBounds, radiusOutline } from './geometry.ts'
import type { Coord } from './geometry.ts'
import type { Spot } from './catalog.ts'
import { SIDES } from './catalog.ts'
import { STATUSES } from './legality.ts'

const latLng = ({ lat, lon }: Coord): L.LatLngTuple => [lat, lon]
const bounds = L.latLngBounds(radiusBounds().map(latLng))
const attribution = `© <a href="${OSM_COPYRIGHT}">OpenStreetMap</a>`

function parkingIcon(spot: Spot, point = false) {
  const { symbol, color } = STATUSES[spot.legality.status]
  const element = document.createElement('span')
  element.className = `parking-mark ${spot.legality.status}`
  element.style.setProperty('--pin', spot.kind === 'sidewalk' ? '#245d79' : color)
  element.textContent = spot.kind === 'sidewalk' ? '↟' : symbol
  return L.divIcon({
    className: `parking-pin pin-${spot.kind}${spot.side ? ` pin-${spot.side}` : ''}${point ? ' pin-component' : ''}`,
    html: element, iconSize: [44, 44], iconAnchor: [22, 22],
  })
}

type Layer = { spot: Spot; layer: L.FeatureGroup; markers: L.Marker[]; paths: L.Path[] }
type Props = { spots: Spot[]; selectedId: string | null; focusId: { id: string } | null; onSelect: (id: string) => void }

export default function ParkingMap({ spots, selectedId, focusId, onSelect }: Props) {
  const container = useRef<HTMLDivElement>(null)
  const mapRef = useRef<L.Map>(null)
  const resetOverview = useRef<() => void>(() => {})
  const spotLayers = useRef(new Map<string, Layer>())
  const onSelectRef = useRef(onSelect)
  const [tileError, setTileError] = useState(false)
  const [mapError, setMapError] = useState(false)

  useEffect(() => { onSelectRef.current = onSelect }, [onSelect])

  useEffect(() => {
    if (!container.current) return
    const node = container.current
    let map: L.Map | undefined
    let observer: ResizeObserver | undefined
    let frame = 0
    try {
      map = L.map(node, { zoomControl: false, scrollWheelZoom: false, preferCanvas: true, zoomSnap: 0.25, maxZoom: 21 })
      const instance = map
      mapRef.current = instance
      instance.attributionControl.setPrefix(false)
      const tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution, maxNativeZoom: 19, maxZoom: 21 })
      let failedTiles = 0
      tiles.on('loading', () => { failedTiles = 0 })
      tiles.on('tileerror', () => { failedTiles++ })
      tiles.on('load', () => setTileError(failedTiles > 0))
      tiles.addTo(instance)
      L.polygon(radiusOutline().map(latLng), {
        color: '#b8452e', weight: 1.5, dashArray: '5 6', fillOpacity: 0.035, interactive: false,
      }).addTo(instance)
      const school = document.createElement('span')
      school.textContent = 'ZSE'
      L.marker(latLng(SCHOOL), {
        icon: L.divIcon({ className: 'school-pin', html: school, iconSize: [46, 34], iconAnchor: [23, 17] }),
        title: 'ZSE Żary · Jana Długosza 23', zIndexOffset: 150, interactive: false, keyboard: false,
      }).addTo(instance)
      L.control.scale({ imperial: false, position: 'bottomleft' }).addTo(instance)
      let overview = true
      let fitting = false
      function fit() {
        fitting = true
        instance.fitBounds(bounds, { padding: [22, 22], animate: false })
        fitting = false
      }
      function setDensity() {
        node.classList.toggle('map-overview', instance.getZoom() < 17.75)
      }
      fit()
      setDensity()
      instance.on('zoomend', setDensity)
      resetOverview.current = () => {
        overview = true
        fit()
      }
      instance.on('dragstart zoomstart', () => {
        if (!fitting) overview = false
      })
      observer = new ResizeObserver(() => {
        cancelAnimationFrame(frame)
        frame = requestAnimationFrame(() => {
          instance.invalidateSize({ pan: false })
          if (overview) fit()
        })
      })
      observer.observe(node)
    } catch {
      setMapError(true)
    }
    const layers = spotLayers.current
    return () => {
      observer?.disconnect()
      cancelAnimationFrame(frame)
      map?.remove()
      mapRef.current = null
      resetOverview.current = () => {}
      layers.clear()
    }
  }, [])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    const layers = spotLayers.current
    const visible = new Set(spots.map(spot => spot.id))
    for (const [id, layer] of layers) if (!visible.has(id)) {
      layer.layer.remove()
      layers.delete(id)
    }
    for (const spot of spots) {
      // Preserve geometries across selection changes. Rebuild when a new snapshot replaces the object.
      const current = layers.get(spot.id)
      if (current && current.spot === spot) continue
      current?.layer.remove()
      const layer = L.featureGroup()
      const paths: L.Path[] = []
      const markers: L.Marker[] = []
      const { color, label } = STATUSES[spot.legality.status]
      const pathStyle = { color: spot.kind === 'sidewalk' ? '#245d79' : color, fillColor: color, weight: 2, fillOpacity: 0.21, bubblingMouseEvents: false }
      for (const area of spot.geometry.areas) {
        paths.push(L.polygon([area.outer, ...area.holes].map(ring => ring.map(latLng)), pathStyle))
      }
      for (const line of spot.geometry.lines) {
        paths.push(L.polyline(line.map(latLng), {
          ...pathStyle, weight: 5, opacity: 0.83,
          dashArray: spot.kind === 'sidewalk' ? '2 5' : spot.kind === 'context' ? '2 7' : spot.kind === 'street' || spot.geometry.incomplete ? '7 6' : undefined,
          dashOffset: spot.side === 'right' ? '6' : '0',
        }))
      }
      for (const path of paths) path.addTo(layer)
      const points = spot.geometry.points.length > 0 ? spot.geometry.points : [spot.point]
      for (const point of points) {
        const description = `${spot.name}${spot.trafficSide ? ` · ${SIDES[spot.trafficSide]}` : ''} · ${label}`
        const marker = L.marker(latLng(point), { icon: parkingIcon(spot, points.length > 1), title: description, alt: description,
          zIndexOffset: spot.kind === 'space' ? 100 : 0 }).addTo(layer)
        markers.push(marker)
      }
      layer.on('click', () => onSelectRef.current(spot.id)).addTo(map)
      // Let Leaflet handle keyboard activation and set an explicit name for div icons.
      for (const marker of markers) marker.getElement()?.setAttribute('aria-label', marker.options.title ?? '')
      const tooltip = document.createElement('span')
      tooltip.textContent = markers[0]?.options.title ?? spot.name
      layer.bindTooltip(tooltip, { direction: 'top' })
      layers.set(spot.id, { spot, layer, markers, paths })
    }
  }, [spots])

  useEffect(() => {
    for (const [id, { paths, markers }] of spotLayers.current) {
      const active = id === selectedId
      for (const path of paths) path.setStyle({ fillOpacity: active ? 0.38 : 0.21 })
      for (const marker of markers) {
        marker.getElement()?.classList.toggle('pin-selected', active)
        marker.setZIndexOffset(active ? 300 : marker.options.icon?.options.className?.includes('pin-space') ? 100 : 0)
      }
    }
  }, [selectedId, spots])

  useEffect(() => {
    if (!focusId || !mapRef.current) return
    const spot = spots.find(item => item.id === focusId.id)
    if (spot) mapRef.current.setView(latLng(spot.point), Math.max(17, mapRef.current.getZoom()), { animate: false })
  }, [focusId, spots])

  return <div className="map-frame">
    <div className="leaflet-map" ref={container} role="region" aria-label="Interaktywna mapa parkowania wokół ZSE w Żarach" />
    <div className="map-radius"><span /> Promień 500 m</div>
    <div className="map-controls" aria-label="Sterowanie mapą">
      <button type="button" aria-label="Powiększ" title="Powiększ" onClick={() => mapRef.current?.zoomIn()}><Plus size={19} /></button>
      <button type="button" aria-label="Pomniejsz" title="Pomniejsz" onClick={() => mapRef.current?.zoomOut()}><Minus size={19} /></button>
      <button type="button" aria-label="Pokaż cały obszar 500 m" title="Pokaż cały obszar 500 m"
        onClick={() => resetOverview.current()}><LocateFixed size={19} /></button>
    </div>
    {tileError && <p className="map-notice" role="status">Część podkładu mapy jest niedostępna.</p>}
    {mapError && <p className="map-notice" role="status">Mapa jest niedostępna. Możesz korzystać z listy.</p>}
  </div>
}
