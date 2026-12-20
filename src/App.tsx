import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowDown, ArrowUpRight, ChevronRight, Clock3, Info, MapPin, RotateCw, Search, X } from 'lucide-react'
import ParkingMap from './parking/ParkingMap.tsx'
import { CITY_PARKING, OSM_COPYRIGHT, SNAPSHOT_MAX_AGE } from './parking/config.ts'
import { buildCatalog, FILTERS, filterSpots, KINDS, SIDES } from './parking/catalog.ts'
import type { Filter, Spot } from './parking/catalog.ts'
import { STATUSES } from './parking/legality.ts'
import type { Status } from './parking/legality.ts'
import { useSnapshot } from './parking/snapshot.ts'
import { wroclawskaObservations } from './parking/wroclawska-observations.ts'
import './App.css'

const date = new Intl.DateTimeFormat('pl-PL', { dateStyle: 'medium', timeZone: 'Europe/Warsaw' })
const formatDate = (value: string) => Number.isFinite(Date.parse(value)) ? date.format(new Date(value)) : 'brak danych'
const accessLabels = { public: 'Ogólnodostępny', private: 'Prywatny', restricted: 'Ograniczony', unknown: 'Brak danych' }
const feeLabels = { paid: 'Płatny', free: 'Bezpłatny', conditional: 'Zależna od warunków', unknown: 'Brak danych' }

function StatusMark({ status }: { status: Status }) {
  const { symbol } = STATUSES[status]
  return <span aria-hidden="true" className={`status-mark status-${status}`}>{symbol}</span>
}

function SpotDetail({ spot, close }: { spot: Spot; close: () => void }) {
  const { legality, osm } = spot
  const sidewalk = spot.kind === 'sidewalk'
  const context = spot.kind === 'context' || sidewalk
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => { heading.current?.focus({ preventScroll: true }) }, [spot.id])
  return <article className="spot-detail" aria-labelledby="spot-heading">
    <div className="detail-top">
      <span>{KINDS[spot.kind]} · {Math.round(spot.distance)} m od ZSE</span>
      <button type="button" className="icon-button" aria-label="Zamknij szczegóły" onClick={close}><X size={20} /></button>
    </div>
    <h2 id="spot-heading" ref={heading} tabIndex={-1}>{spot.name}</h2>
    <div className={`detail-status status-${legality.status}`}>
      <StatusMark status={legality.status} />
      <div><strong>{STATUSES[legality.status].label}</strong><p>{legality.reason}</p></div>
    </div>
    <dl className="spot-facts">
      <div><dt>Typ</dt><dd>{spot.typeLabel}</dd></div>
      {sidewalk ? <div><dt>{osm ? 'Szerokość wg OSM' : 'Wolne przejście'}</dt><dd>{spot.sidewalkWidth ?? 'Brak pomiaru'}</dd></div> : context ? <>
        <div><dt>Kierunek ruchu wg OSM</dt><dd>{spot.oneWay ? 'Jednokierunkowy' : 'Brak potwierdzonego ruchu jednokierunkowego'}</dd></div>
        <div><dt>Chodnik wg OSM</dt><dd>{spot.sidewalk}</dd></div>
      </> : <>
        <div><dt>Dostęp</dt><dd>{accessLabels[legality.access]}</dd></div>
        <div><dt>Opłata</dt><dd>{feeLabels[legality.fee]}</dd></div>
        <div><dt>Liczba stanowisk</dt><dd>{spot.capacity ?? 'Brak danych'}</dd></div>
      </>}
      {spot.trafficSide && <div><dt>{spot.oneWay ? 'Strona w kierunku jazdy' : 'Strona wg kierunku drogi w OSM'}</dt><dd>{SIDES[spot.trafficSide]}</dd></div>}
      {spot.orientation && <div><dt>Ustawienie</dt><dd>{spot.orientation} {spot.orientationSource && '(odczyt z ortofotomapy)'}</dd></div>}
      {spot.accessible && <div><dt>Miejsca dla osób z niepełnosprawnościami</dt><dd>{spot.disabledCapacity ?? 'Oznaczone w OSM'}</dd></div>}
    </dl>
    {(spot.local || spot.observation || legality.conditions.length > 0 || spot.crossesBoundary || spot.geometry.incomplete || spot.kind === 'street' || context) && <div className="detail-notes">
      <h3>Zasady i uwagi</h3>
      <ul>
        {legality.conditions.map(condition => <li key={condition}>{condition}</li>)}
        {spot.crossesBoundary && <li>Część geometrii wykracza poza granicę 500 m.</li>}
        {spot.geometry.incomplete && <li>Pokazano dostępne fragmenty geometrii.</li>}
        {spot.observation && <li>{spot.observation.note}</li>}
        {spot.local && <li>{spot.local.note}</li>}
        {spot.kind === 'street' && <li>Linia wskazuje odcinek drogi opisany tagiem parkowania. Dokładne położenie stanowisk jest nieznane.</li>}
        {context && <>
          {!sidewalk && legality.status !== 'prohibited' && <li>Na jezdni sprawdź zakazy, skrzyżowania, przejścia i wjazdy. Pojazd musi być widoczny i nie może utrudniać ruchu.</li>}
          {spot.oneWay && legality.status !== 'prohibited' && <li>Na obszarze zabudowanym na ulicy jednokierunkowej ustawa przewiduje wyjątek od zakazu postoju przy lewej krawędzi. Nadal obowiązują pozostałe ograniczenia.</li>}
          {legality.status !== 'prohibited' && <li>Na drodze dla pieszych sprawdź oznakowanie, ustawienie pojazdu i co najmniej 1,5 m wolnego przejścia. Szerokość całego chodnika może różnić się od szerokości dostępnej pieszym.</li>}
          <li><a href="https://eli.gov.pl/eli/DU/1997/602/ogl">Art. 46–49 Prawa o ruchu drogowym</a></li>
        </>}
      </ul>
    </div>}
    <div className="detail-source">
      <strong>Źródło i pewność</strong>
      {!context && !spot.local && <p>{legality.certainty}. {legality.basis === 'inferred' ? 'Klasyfikacja na podstawie zakresu i kompletności tagów OSM.'
        : legality.basis === 'osm' ? 'Ograniczenia z tagów OSM wymagają porównania z oznakowaniem.' : 'Klasyfikacja wykorzystuje udokumentowane ustalenie.'}</p>}
      {osm && <>
        <p>Ostatnia edycja obiektu OSM · {osm.updatedAt ? formatDate(osm.updatedAt) : 'brak daty'}</p>
        <a href={`https://www.openstreetmap.org/${osm.type}/${osm.id}`} target="_blank" rel="noreferrer">Otwórz obiekt w OpenStreetMap <ArrowUpRight size={15} /></a>
      </>}
      {spot.observation && <p><a href={spot.observation.url} target="_blank" rel="noreferrer">Ortofotomapa GUGiK · obserwacja z 20 gru 2026 <ArrowUpRight size={15} /></a></p>}
      {spot.local && <>
        <p><a href={spot.local.url} target="_blank" rel="noreferrer">Ortofotomapa GUGiK · obserwacja z {formatDate(spot.local.checkedAt)} <ArrowUpRight size={15} /></a></p>
        {spot.local.sources?.map(source => <p key={source.url}>
          <a href={source.url} target="_blank" rel="noreferrer">{source.label} <ArrowUpRight size={15} /></a>
        </p>)}
      </>}
      {legality.verification && <>
        <p><a href={legality.verification.url} target="_blank" rel="noreferrer">{legality.verification.label} <ArrowUpRight size={15} /></a></p>
        <p>Data sprawdzenia źródła · {formatDate(legality.verification.checkedAt)}</p>
        {legality.verification.sources?.map(source => <p key={source.url}>
          <a href={source.url} target="_blank" rel="noreferrer">{source.label} <ArrowUpRight size={15} /></a>
        </p>)}
      </>}
    </div>
  </article>
}

function App() {
  const { snapshot, request, reload } = useSnapshot()
  const [filter, setFilter] = useState<Filter>('all')
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [focusId, setFocusId] = useState<{ id: string } | null>(null)
  const lastTrigger = useRef<HTMLElement | null>(null)
  const catalog = useMemo(() => buildCatalog(snapshot?.elements ?? [], Date.now(), wroclawskaObservations), [snapshot])
  const roadMode = filter === 'roads'
  const sidewalkMode = filter === 'kerb'
  const visible = useMemo(() => {
    const entries = roadMode ? catalog.roads : sidewalkMode || filter === 'all' && query.trim()
      ? [...catalog.spots, ...catalog.sidewalkReviews] : catalog.spots
    return filterSpots(entries, filter, query)
  }, [catalog, filter, query, roadMode, sidewalkMode])
  const selected = visible.find(spot => spot.id === selectedId)
  const stale = snapshot && Date.now() - Date.parse(snapshot.osmBase) > SNAPSHOT_MAX_AGE

  const select = useCallback((id: string, focus = false) => {
    const active = document.activeElement
    if (active instanceof HTMLElement && !active.closest('.spot-detail')) lastTrigger.current = active
    setSelectedId(id)
    setFocusId(focus ? { id } : null)
  }, [])

  const close = useCallback(() => {
    setSelectedId(null)
    setFocusId(null)
    const trigger = lastTrigger.current
    if (trigger && trigger !== document.body) requestAnimationFrame(() => trigger.focus({ preventScroll: true }))
  }, [])

  useEffect(() => {
    if (!selected) return
    const handleKey = (event: KeyboardEvent) => { if (event.key === 'Escape') close() }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [selected, close])

  function reset() {
    setFilter('all')
    setQuery('')
    setSelectedId(null)
    setFocusId(null)
  }

  function changeFilter(value: Filter) {
    setFilter(value)
    setSelectedId(null)
    setFocusId(null)
  }

  return <main className="app-shell">
    <header className="topbar">
      <a className="brand" href="/" aria-label="zegarek.tech — strona główna"><span className="brand-icon"><Clock3 size={19} /></span><span>zegarek<span className="brand-dot">.</span>tech</span></a>
      <nav className="topbar-nav" aria-label="Nawigacja"><a href="#mapa" aria-current="location">Mapa</a><a href="#jak-czytac">Zasady i źródła <ArrowDown size={14} /></a></nav>
    </header>

    <section className="intro" aria-labelledby="page-title">
      <div>
        <p className="area-label"><MapPin size={16} aria-hidden="true" /> Żary, ul. Jana Długosza 23</p>
        <h1 id="page-title">Parkowanie przy <span>ZSE.</span></h1>
        <p className="intro-lead">Miejsca postojowe w promieniu 500 m od szkoły wraz z informacją o dostępie i ograniczeniach.</p>
      </div>
    </section>

    <section className="workspace" id="mapa" aria-label="Mapa i katalog parkingów">
      <div className="map-toolbar">
        <label className="search-field"><Search size={18} aria-hidden="true" />
          <input type="search" aria-label="Szukaj miejsc" placeholder="Szukaj po nazwie lub typie" value={query} onChange={event => {
            setQuery(event.target.value)
            setSelectedId(null)
            setFocusId(null)
          }} />
        </label>
        <label className="filter-field"><span>Filtr</span>
          <select aria-label="Filtr miejsc" value={filter} onChange={event => changeFilter(event.target.value as Filter)}>
            {Object.entries(FILTERS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
        </label>
        <button className="quick-filter" type="button" aria-pressed={filter === 'parallel'}
          onClick={() => changeFilter(filter === 'parallel' ? 'all' : 'parallel')}>Równoległe</button>
        <button className="quick-filter" type="button" aria-pressed={roadMode}
          onClick={() => changeFilter(roadMode ? 'all' : 'roads')}>Ulice do sprawdzenia</button>
        <button className="quick-filter" type="button" aria-pressed={sidewalkMode}
          onClick={() => changeFilter(sidewalkMode ? 'all' : 'kerb')}>Chodniki</button>
        {(filter !== 'all' || query) && <button className="text-button" type="button" onClick={reset}>Pokaż wszystkie</button>}
      </div>
      <div className="map-layout">
        <ParkingMap spots={visible} selectedId={selected?.id ?? null} focusId={focusId} onSelect={select} />
        <aside className="parking-panel" aria-label="Katalog miejsc">
          <div className="panel-heading">
            <h2>{roadMode ? 'Ulice do sprawdzenia' : sidewalkMode ? 'Chodniki i postój' : 'Miejsca na mapie'}</h2>
            <span className="spot-count" aria-live="polite" aria-label={`Liczba obiektów: ${visible.length}`}>{visible.length}</span>
          </div>
          <div className="data-status" role="status">
            {snapshot && <span>Stan bazy OSM · {formatDate(snapshot.osmBase)}</span>}
            {request === 'loading' && !snapshot && <span>Wczytywanie danych parkingowych…</span>}
            {request === 'error' && <span>{snapshot ? 'Wyświetlamy ostatnie zapisane dane.' : 'Dane parkingowe są chwilowo niedostępne.'}</span>}
            {stale && <span>Zapis jest starszy niż 48 godzin. Sprawdź aktualne oznakowanie.</span>}
            {request === 'error' && <button type="button" className="text-button" onClick={reload}><RotateCw size={15} /> Wczytaj ponownie</button>}
            {catalog.withoutGeometry > 0 && <span>OSM zwrócił obiekty bez geometrii pozwalającej sprawdzić, czy leżą w promieniu.</span>}
          </div>
          {roadMode && <p className="road-note">Sprawdzony obszar to 200 m od ZSE. Niebieskie linie pokazują osobno zmapowane chodniki. Na pobliskich ulicach sprawdź znaki i wolne przejście.</p>}
          {sidewalkMode && <p className="road-note">Niebieskie linie wskazują chodniki do sprawdzenia. Przed postojem sprawdź oznakowanie i co najmniej 1,5 m wolnego przejścia dla pieszych.</p>}
          <ul className="spot-list" aria-label={roadMode ? 'Lista odcinków ulic' : sidewalkMode ? 'Lista chodników i miejsc postojowych' : 'Lista obiektów parkingowych'}>
            {visible.map(spot => <li key={spot.id}>
              <button type="button" className="spot-card" aria-expanded={selected?.id === spot.id} onClick={() => select(spot.id, true)}>
                <span className={`spot-kind kind-${spot.kind}`} aria-hidden="true">{spot.kind === 'lot' ? 'P' : spot.kind === 'space' ? 'S' : spot.kind === 'street' ? '↔' : spot.kind === 'context' ? '!' : spot.kind === 'sidewalk' ? '↟' : 'G'}</span>
                <span className="spot-copy">
                  <strong>{spot.name}</strong>
                  <span>{spot.trafficSide ? SIDES[spot.trafficSide] : spot.kind === 'context' && spot.oneWay ? 'Jednokierunkowa' : KINDS[spot.kind]}{spot.orientation ? ` · ${spot.orientation}` : ''} · {Math.round(spot.distance)} m</span>
                  <span className={`spot-status status-${spot.legality.status}`}><StatusMark status={spot.legality.status} /> {STATUSES[spot.legality.status].label}</span>
                </span>
                <ChevronRight className="spot-arrow" size={18} aria-hidden="true" />
              </button>
            </li>)}
          </ul>
          {snapshot && !visible.length && <p className="panel-empty">{roadMode || catalog.spots.length ? 'Brak wyników dla tych ustawień.' : 'OSM nie zwrócił obiektów parkingowych w tym promieniu.'}</p>}
          {selected && <SpotDetail spot={selected} close={close} />}
        </aside>
        <div className="map-legend" aria-label="Legenda statusów">
          {Object.entries(STATUSES).map(([status, { label }]) => <span key={status} className={`status-${status}`}><StatusMark status={status as Status} />{label}</span>)}
        </div>
      </div>
    </section>

    <section className="guidance" id="jak-czytac" aria-labelledby="guidance-title">
      <div><span className="guidance-icon"><Info size={20} aria-hidden="true" /></span><h2 id="guidance-title">Zasady i źródła</h2></div>
      <details>
        <summary>Co obejmuje mapa?</summary>
        <p>Odległości mierzymy w linii prostej do najbliższego fragmentu. Licznik obejmuje obiekty OSM i uzupełnienia z ortofotomapy. Przybliżoną geometrię opisujemy w szczegółach miejsca.</p>
        <p>OSM opisuje infrastrukturę i może pomijać miejsca oraz aktualne zasady. Szczegóły obiektu pokazują źródło oceny i datę edycji. Dane o wolnych stanowiskach są niedostępne. Dane mapowe: <a href={OSM_COPYRIGHT}>OpenStreetMap, licencja ODbL</a>. Adres szkoły: <a href="https://zse.zary.pl/kontakt/">ZSE Żary</a>.</p>
      </details>
      <details>
        <summary>Co sprawdzić przed postojem?</summary>
        <p>Sprawdź znaki na wjeździe, oznakowanie miejsca i tabliczki z wyjątkami. B-35 oznacza zakaz postoju, a B-36 zakaz zatrzymywania się. W strefie zamieszkania wolno parkować tylko w miejscach wyznaczonych. W oznakowanej strefie ruchu stosuje się przepisy ruchu drogowego również na drodze wewnętrznej.</p>
        <p>Art. 49 przewiduje wyjątek dla lewej krawędzi jezdni na obszarze zabudowanym na ulicy jednokierunkowej lub jezdni dwukierunkowej o małym ruchu. Nadal obowiązują pozostałe zakazy i wymagania dotyczące widoczności i swobodnego ruchu.</p>
        <p>Przy postoju kołami jednego boku lub przedniej osi na drodze dla pieszych pojazd samochodowy musi mieć DMC do 2,5 t. Sprawdź brak zakazu i zostaw pieszym co najmniej 1,5 m swobodnego przejścia. Ustawienie przednią osią nie może tamować ruchu na jezdni. Dla całego samochodu osobowego art. 47 ust. 2 przewiduje postój przy krawędzi jezdni, z zachowaniem braku zakazu i swobodnego przejścia. Miejsce oznaczone dla posiadaczy karty parkingowej wymaga odpowiedniego uprawnienia. <a href="https://eli.gov.pl/eli/DU/1997/602/ogl">Prawo o ruchu drogowym, art. 8 i 46–49</a> · <a href="https://eli.gov.pl/eli/DU/2002/1393/ogl">Znaki i sygnały drogowe</a></p>
      </details>
      <details>
        <summary>Gdzie sprawdzić miejskie opłaty?</summary>
        <p>Urząd Miasta Żary publikuje wykaz ulic strefy płatnego parkowania i zasady opłat. Dla konkretnego stanowiska sprawdź oznakowanie oraz informacje na parkomacie. <a href={CITY_PARKING}>Komunikat Urzędu Miasta Żary</a></p>
      </details>
    </section>
    <footer className="site-footer"><span>zegarek<span className="brand-dot">.</span>tech</span><a href={OSM_COPYRIGHT}>© OpenStreetMap contributors</a></footer>
  </main>
}

export default App
