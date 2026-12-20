import type { Coord } from './geometry.ts'

export type LocalObservation = {
  id: string
  name: string
  kind: 'lot' | 'sidewalk'
  line: Coord[]
  url: string
  checkedAt: string
  note: string
  sources?: { label: string; url: string }[]
}

const url = 'https://mapy.geoportal.gov.pl/wss/service/PZGIK/ORTO/WMS/HighResolution?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&LAYERS=Raster&STYLES=&SRS=EPSG:4326&BBOX=15.14205,51.63532,15.14338,51.63585&WIDTH=1400&HEIGHT=900&FORMAT=image%2Fjpeg'
const checkedAt = '2026-12-20'

// Lines follow visible features. Their endpoints do not mark the extent of any parking permission.
export const wroclawskaObservations: LocalObservation[] = [{
  id: 'survey:wroclawska-21-bay',
  name: 'Zatoczka przy Banku Spółdzielczym · Wrocławska 21',
  kind: 'lot',
  line: [
    { lat: 51.6354955, lon: 15.1425820 },
    { lat: 51.6354743, lon: 15.1427863 },
    { lat: 51.6354454, lon: 15.1430237 },
  ],
  url, checkedAt,
  note: 'Przy północnej krawędzi jezdni widać poszerzenie z pojazdem ustawionym równolegle. Linia pokazuje jego przybliżony przebieg. Sprawdź aktualne oznakowanie, dostęp i opłaty.',
  sources: [{ label: 'Bank Spółdzielczy · oddział przy Wrocławskiej 21', url: 'https://www.bsilowa.pl/placowki' }],
}, {
  id: 'survey:wroclawska-21-north-sidewalk',
  name: 'Chodnik przy Banku Spółdzielczym · Wrocławska 21',
  kind: 'sidewalk',
  line: [
    { lat: 51.6355155, lon: 15.1424870 },
    { lat: 51.6355149, lon: 15.1425592 },
    { lat: 51.6354914, lon: 15.1427863 },
    { lat: 51.6354713, lon: 15.1430380 },
  ],
  url, checkedAt,
  note: 'Przybliżony przebieg chodnika po stronie banku, obok utwardzonego poszerzenia. Przed postojem sprawdź znaki na odcinku i zmierz wolne przejście dla pieszych.',
}, {
  id: 'survey:wroclawska-21-south-sidewalk',
  name: 'Chodnik po przeciwnej stronie banku · Wrocławska',
  kind: 'sidewalk',
  line: [
    { lat: 51.6354643, lon: 15.1422352 },
    { lat: 51.6354425, lon: 15.1424139 },
  ],
  url, checkedAt,
  note: 'Widoczny fragment chodnika po południowej stronie. Odcinek jest blisko przejścia dla pieszych. Sprawdź odległość od przejścia, oznakowanie i wolną szerokość dla pieszych.',
}]
