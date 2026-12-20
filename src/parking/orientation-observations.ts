// The outlines were matched to the GUGiK orthophoto. These observations
// describe visible infrastructure and do not determine parking permission.
const ortho = 'https://mapy.geoportal.gov.pl/wss/service/PZGIK/ORTO/WMS/HighResolution'
const image = (bbox: string) => `${ortho}?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&LAYERS=Raster&STYLES=&SRS=EPSG:4326&BBOX=${bbox}&WIDTH=1400&HEIGHT=1070&FORMAT=image%2Fjpeg`

const west = image('15.14015,51.63322,15.14345,51.63504')
const east = image('15.14285,51.63370,15.14592,51.63525')
const north = image('15.14155,51.63499,15.14582,51.63620')
const south = image('15.1403,51.6326,15.14615,51.6342')
const frontage = image('15.14195,51.63412,15.14487,51.63530')
const station = image('15.13715,51.63457,15.13855,51.63520')
const rynek = image('15.14293,51.63795,15.1442,51.63844')
const srodmiejska = image('15.13696,51.63546,15.13797,51.63657')

type Observation = {
  street?: string
  osmUpdatedAt: string
  url: string
  orientation?: 'parallel' | 'perpendicular' | 'diagonal'
  note: string
}

const row = (osmUpdatedAt: string, url: string, note: string, street?: string, orientation?: Observation['orientation']): Observation =>
  ({ osmUpdatedAt, url, note, street, orientation })

const aleja = row('2026-07-12T12:55:19Z', image('15.14955,51.63448,15.15039,51.63571'),
  'Widoczne wyodrębnione zatoki równoległe po wschodniej stronie alei, rozdzielone wjazdami.', 'Aleja Wojska Polskiego', 'parallel')
const westWroclawska = row('2026-07-04T14:50:25Z', image('15.13810,51.63592,15.13969,51.63640'),
  'Widoczny równoległy układ przy południowej krawędzi ulicy.', 'Wrocławska', 'parallel')
const srod = row('2026-07-04T14:50:25Z', srodmiejska,
  'Widoczny równoległy układ po wschodniej stronie ulicy.', 'Śródmiejska', 'parallel')
const market = row('2025-06-10T17:36:33Z', rynek,
  'Na obrazie widać ukośnie wyznaczone stanowiska, w tym stanowiska z niebieskim oznaczeniem dostępności. Sprawdź aktualne znaki przy stanowisku.', 'Rynek', 'diagonal')

export const parkingObservations: Readonly<Record<string, Observation | undefined>> = {
  'way/1537682485': aleja,
  'way/1537682486': aleja,
  'way/1537682515': aleja,
  'way/1537682517': aleja,
  'way/1537682518': aleja,
  'way/1537682519': aleja,
  'way/1535211645': westWroclawska,
  'way/1535211647': westWroclawska,
  'way/1535211644': { ...westWroclawska, url: image('15.13747,51.63611,15.13853,51.63658') },
  'way/1535211622': srod,
  'way/1535211627': srod,
  'way/1205091028': { ...srod, osmUpdatedAt: '2023-09-05T00:21:22Z',
    note: 'Widoczny równoległy układ. Na obrazie jedno ze stanowisk ma niebieskie oznaczenie dostępności. Sprawdź aktualne oznakowanie.' },
  'way/587475188': market,
  'way/1393981299': market,
  'way/1286842962': row('2026-07-31T18:58:55Z', image('15.14235,51.63676,15.14315,51.63719'),
    'Widoczny rząd pojazdów ustawionych prostopadle do ulicy, pomiędzy chodnikiem a jezdnią. Przy końcach zatoki znajdują się przejścia dla pieszych.', 'Podwale', 'perpendicular'),
  'way/1366206246': row('2025-03-11T12:02:16Z', image('15.14595,51.63725,15.14655,51.63770'),
    'Korony drzew zasłaniają część obrysu. Układ prostopadły pochodzi z tagu OSM.', 'Podwale'),
  'way/1375051128': row('2026-04-12T12:17:04Z', station,
    'Po południowej stronie ul. Długosza przy dojściu do dworca widać rząd prostopadle ustawionych aut. Zasady dostępu i postoju wymagają sprawdzenia przy wjeździe.', 'Jana Długosza przy PKP', 'perpendicular'),
  'way/1375051127': row('2025-05-02T09:52:49Z', station,
    'Pas po południowej stronie ulicy, na zachód od przejścia. Cień zasłania oznakowanie części stanowisk. Układ i przeznaczenie wymagają sprawdzenia na miejscu.', 'Jana Długosza przy PKP'),
  'way/1375051137': row('2025-04-19T10:53:16Z', station,
    'Po północnej stronie ulicy widać pojazdy przy krawędzi. Zdjęcie nie pozwala rozstrzygnąć granic stanowisk ani ich przeznaczenia.', 'Jana Długosza przy PKP'),
  'way/1540225490': row('2026-07-18T11:13:16Z', west,
    'Plac w głębi terenu przy szkole. OSM oznacza dostęp jako prywatny. Szkoła opisuje jedno stanowisko dostępne na parkingu szkolnym, bez planu wskazującego jego dokładne położenie.'),
  'way/1370528190': row('2025-04-19T16:55:12Z', west, 'Utwardzony dojazd i plac za chodnikiem. OSM wskazuje dostęp dla klientów.'),
  'way/1370923183': row('2025-03-24T16:44:48Z', west, 'Widoczny plac parkingowy przy budynku hotelu, oddzielony od jezdni chodnikiem.'),
  'way/1371335860': row('2025-03-25T19:53:14Z', west, 'Utwardzony fragment przy wewnętrznym dojeździe i boisku. Brak czytelnych granic stanowisk na obrazie.'),
  'way/1371335861': row('2025-03-25T19:53:14Z', west, 'Plac przy budynkach za boiskiem. Zasady wjazdu i przeznaczenie części nawierzchni wymagają sprawdzenia.'),
  'way/1378109024': row('2025-04-19T16:39:19Z', east, 'Utwardzony fragment przed posesją po południowej stronie Długosza, za przebiegiem chodnika. Sprawdź zasady wjazdu.'),
  'way/1378109025': row('2025-04-16T17:06:32Z', east, 'Mały utwardzony fragment przy wjeździe na posesję, obok przejścia dla pieszych. Dostęp wymaga weryfikacji.'),
  'way/1378394437': row('2025-04-17T17:34:33Z', north, 'Większość obrysu jest w cieniu i pod drzewami. Nie da się odczytać wyznaczonych stanowisk.'),
  'way/1530186914': row('2026-06-16T19:50:22Z', north, 'Widać układ prostopadły przed obiektem handlowym. Zasięg parkingu klientowskiego i zasady przy wjeździe wymagają sprawdzenia.', 'Wrocławska', 'perpendicular'),
  'way/1530186915': row('2026-06-16T19:50:22Z', north, 'Fragment przy wjeździe na teren sklepu. Cień utrudnia odczyt układu i granic stanowisk.'),
  'way/1370923189': row('2025-03-24T16:44:48Z', west, 'Utwardzony plac między budynkiem a torami. Dostęp z publicznej ulicy wymaga sprawdzenia.'),
  'way/1382739460': row('2025-05-01T10:23:51Z', north, 'Wewnętrzny plac przy zabudowie po północnej stronie Wrocławskiej. Obrys miejscami jest nieczytelny na zdjęciu.'),
  'way/1378388727': row('2025-04-17T17:06:18Z', west, 'Mały plac za chodnikiem przy Długosza. Oznakowanie i dostęp wymagają sprawdzenia.'),
  'way/1378388726': row('2025-04-17T17:06:18Z', west, 'Widoczny plac przy dojeździe do budynków, poza jezdnią Długosza.'),
  'way/1378394424': row('2025-04-17T17:34:33Z', west, 'Plac przy skrzyżowaniu Długosza i 1 Maja, oddzielony od jezdni pasem pieszym. Sprawdź zasady wjazdu.'),
  'way/1379146015': row('2025-04-20T16:51:01Z', east, 'Utwardzony plac przy przedszkolu, za chodnikiem od ul. Pokoju. Placówka potwierdza adres, bez opublikowanych zasad postoju.'),
  'way/1364037243': row('2025-03-02T15:25:22Z', north, 'Pas na terenie przy zabudowie, z dojazdem poza jezdnią główną. Przeznaczenie i dostęp wymagają sprawdzenia.'),
}

const dlugoszaJunction = 'W części przy rozdziale jezdni widać przejścia, wyspy i wloty ulic. Brakuje podstaw do wskazania konkretnego stanowiska przy krawędzi.'
const oneMaja = 'W rejonie Długosza i Wrocławskiej widać przejścia, wjazdy i pasy przy skrzyżowaniach. Place obok drogi mają osobne obrysy.'
const witosa = 'Przy wlotach do przejazdu pod torami widoczne są wyspy, przejścia i rozdzielenie jezdni. Sprawdzenie dotyczy fragmentu w promieniu 200 m.'

export const roadObservations: Readonly<Record<string, Observation | undefined>> = {
  'way/127005759': row('2026-06-23T05:03:06Z', frontage, 'Przed ZSE widać jezdnię i chodniki po obu stronach. Na obrazie przed wejściem do ZSE nie widać wydzielonej zatoki. Sprawdź znaki przy wjazdach i przejściach.'),
  'way/136925563': row('2025-04-17T17:34:33Z', west, dlugoszaJunction),
  'way/1307655063': row('2025-04-17T17:34:33Z', west, dlugoszaJunction),
  'way/1282575899': row('2025-04-17T17:34:33Z', west, dlugoszaJunction),
  'way/1377359765': row('2025-04-14T05:58:30Z', west, oneMaja),
  'way/28330019': row('2025-11-09T13:04:01Z', north, oneMaja),
  'way/1377359762': row('2025-11-09T13:07:25Z', west, oneMaja),
  'way/1377359763': row('2025-11-09T13:08:04Z', west, oneMaja),
  'way/127005765': row('2026-07-18T11:13:16Z', north, 'Widać chodniki oraz osobno zmapowane place i wjazdy do posesji. Zasady postoju przy krawędzi jezdni wymagają oględzin znaków.'),
  'way/291865014': row('2026-07-04T14:50:25Z', north, 'Ustalenie dotyczy fragmentu w promieniu 200 m, w rejonie 1 Maja. Wydzielone zatoki bliżej centrum są osobnymi obiektami.'),
  'way/80938903': row('2026-06-27T15:52:43Z', east, 'W rejonie Długosza i Pokoju widać przejścia i wjazdy. OSM opisuje chodniki po obu stronach.'),
  'way/127004518': row('2025-05-18T08:13:31Z', east, 'Na ul. Pokoju widać pojazdy przy krawędzi. Obraz nie rozstrzyga, czy mogą tam stać, ani jaka szerokość przejścia zostaje pieszym.'),
  'way/95601307': row('2024-05-13T19:17:45Z', west, witosa),
  'way/1282575898': row('2025-04-17T17:34:33Z', west, witosa),
  'way/336082629': row('2026-06-23T05:03:06Z', south, witosa),
  'way/1531560805': row('2026-06-23T05:03:06Z', south, witosa),
  'way/127000428': row('2026-06-23T05:03:06Z', south, 'W objętym sprawdzeniem fragmencie przy torach widoczne są wloty ulic, przejścia i wyspy.'),
  'way/171886433': row('2025-04-19T10:19:35Z', south, 'Sprawdzony fragment obejmuje wlot od strony Kujawskiej i przejście dla pieszych.'),
  'way/95601305': row('2025-05-17T15:37:28Z', south, 'Sprawdzony fragment w rejonie skrzyżowania z Pokoju. Zaobserwowany układ ulicy nie wystarcza do wyznaczenia legalnego postoju.'),
  'way/1007371070': row('2025-04-19T16:55:12Z', frontage, 'Chodnik po przeciwnej stronie jezdni względem szkoły. Brakuje terenowego pomiaru wolnego przejścia.', 'Jana Długosza'),
  'way/1082058000': row('2025-04-17T16:23:14Z', frontage, 'Chodnik po stronie szkoły. Brakuje terenowego pomiaru wolnego przejścia.', 'Jana Długosza'),
  'way/1082058001': row('2026-07-18T11:13:16Z', frontage, 'Chodnik od strony szkoły z dojściami do posesji. Brakuje terenowego pomiaru wolnego przejścia.', 'Jana Długosza'),
  'way/1082057997': row('2026-06-16T19:50:22Z', north, 'Chodnik wzdłuż Wrocławskiej. Na obrazie widać wjazdy i utwardzone place przy budynkach.', 'Wrocławska'),
}
