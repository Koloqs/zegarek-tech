// The outlines were matched to curbside bays in the GUGiK orthophoto.
// Orientation describes the physical layout. Parking rules are assessed separately.
const ortho = 'https://mapy.geoportal.gov.pl/wss/service/PZGIK/ORTO/WMS/HighResolution'
const image = (bbox: string) => `${ortho}?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&LAYERS=Raster&STYLES=&SRS=EPSG:4326&BBOX=${bbox}&WIDTH=950&HEIGHT=745&FORMAT=image%2Fjpeg`

const aleja = {
  street: 'Aleja Wojska Polskiego',
  osmUpdatedAt: '2026-07-12T12:55:19Z',
  url: image('15.14955,51.63448,15.15039,51.63571'),
}
const wroclawska = {
  street: 'Wrocławska',
  osmUpdatedAt: '2026-07-04T14:50:25Z',
  url: image('15.13810,51.63592,15.13969,51.63640'),
}

type Observation = typeof aleja
export const parallelBays: Readonly<Record<string, Observation | undefined>> = {
  'way/1537682485': aleja,
  'way/1537682486': aleja,
  'way/1537682515': aleja,
  'way/1537682517': aleja,
  'way/1537682518': aleja,
  'way/1537682519': aleja,
  'way/1535211645': wroclawska,
  'way/1535211647': wroclawska,
}
