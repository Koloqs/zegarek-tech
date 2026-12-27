import { useEffect, useEffectEvent, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowUpRight,
  Pause,
  Camera,
  Images,
  Download,
  Check,
  Rotate3D,
  BookOpen,
  Box,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Focus,
  Layers,
  Maximize,
  Minus,
  Mouse,
  Move3d,
  Plus,
  RotateCcw,
  Scan,
  Search,
  X,
  Menu,
  PlayCircle,
} from 'lucide-react'
import type { Group, Material, Mesh, Texture } from 'three'
import { systems, type System, type Joint } from './model.ts'
import { viewer, views, type Viewer, type View, type Settings } from './viewer.ts'
import { specs, interior, chapter, publications, matchQuery, sourceName } from './sources.ts'
import Lessons from './Lessons.tsx'
import { c3Origins, c3Specs, dieselGuide, golfHistory, isC3, isGolf, petrolGuide, vehicle, vehicleName, vehicles } from './vehicle.ts'

function VehicleSwitch() {
  return (
    <div className="vehicleSwitch" role="group" aria-label="Wybór samochodu">
      {Object.values(vehicles).map(({ asset, name, generation, label }) => (
        <a
          key={asset}
          href={asset === 'almera' ? location.pathname : '?car=' + asset}
          aria-current={vehicle.asset === asset ? 'page' : undefined}
          aria-label={asset === 'c3' ? name : name + ' ' + generation}
        >
          {label}
        </a>
      ))}
    </div>
  )
}

function disposeShell(shell: Group) {
  const materials = new Set<Material>()
  const textures = new Set<Texture>()
  shell.traverse((object) => {
    const mesh = object as Mesh
    if (!mesh.isMesh) return
    mesh.geometry.dispose()
    for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material])
      materials.add(material)
  })
  for (const material of materials) {
    for (const value of Object.values(material)) {
      if (value?.isTexture) textures.add(value as Texture)
    }
    material.dispose()
  }
  for (const texture of textures) {
    if (texture.image instanceof ImageBitmap) texture.image.close()
    texture.dispose()
  }
}

const initial: Settings = {
  system: null,
  selected: null,
  opened: [],
  spread: 0,
  isolated: false,
  xray: false,
}
const joints: Joint[] = ['Maska', 'Drzwi', 'Bagażnik']
function PanelIcon({ joint }: { joint: Joint }) {
  return (
    <svg
      viewBox="0 0 42 23"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <path d="M5 18H2v-5l2-2 9-2 6-5q1-1 4-1h8l6 7 3 2v6h-4M13 18h15M14 9h20M24 9V4" />
      <circle cx="9" cy="18" r="3.3" />
      <circle cx="32" cy="18" r="3.3" />
      {joint === 'Drzwi' ? (
        <path d="M15 10v7h9v-7m-3 2h1" stroke="var(--accent)" />
      ) : joint === 'Maska' ? (
        <path d="M3 4l10 5" stroke="var(--accent)" strokeWidth="2.4" />
      ) : (
        <path d="M31 3l10-1" stroke="var(--accent)" strokeWidth="2.4" />
      )}
    </svg>
  )
}
function Thumbnail({ index }: { index: number }) {
  return (
    <span
      aria-hidden="true"
      className="thumb"
      style={{ backgroundImage: vehicle.asset === 'almera' ? undefined : `url('./${vehicle.asset}-catalog.png')`, backgroundPosition: (index % 2) * 100 + '% ' + (Math.floor(index / 2) * 100) / 3 + '%' }}
    />
  )
}
function lessonFor(part: Viewer['parts'][number]) {
  if (part.system === 'Napęd') return 2
  if (isC3 && part.name.startsWith('Bęben hamulcowy')) return
  if (part.system === 'Hamulce') return 4
  if (isGolf && part.name === 'Listwa MPI i wtryskiwacze') return 0
  if (part.system !== 'Silnik') return
  if (/cieczy|chłodnic|Termostat|wyrównawczy/.test(part.name)) return 3
  if (!isGolf && /Turbosprężarka|Kolektor|powietrza/.test(part.name)) return 1
  if (/Tłok|Wał|Głowica|Blok|Wtryskiwacze/.test(part.name)) return 0
  if (isGolf && part.name === 'Świece zapłonowe') return 0
}
function confidence(part: Viewer['parts'][number]) {
  if (isC3 || isGolf) return 'Odwzorowanie poglądowe · kształt i położenie detali są przybliżone.'
  if (part.system === 'Nadwozie') return 'Średnia · proporcje na podstawie zdjęć.'
  if (part.system === 'Wnętrze') return 'Niska · wyposażenie dobrano orientacyjnie.'
  if (/Przewody|Wiązka|Pasek|Łańcuchy|Wałki|wydechowa/.test(part.name))
    return 'Niska · układ schematyczny, bez dokładnej trasy lub wymiarów.'
  return 'Średnia · funkcja według dokumentacji N16, geometria i położenie przybliżone.'
}
const frames = [
  {
    id: 'studio',
    label: 'Nadwozie',
    view: 'Perspektywa',
    alt: isGolf
      ? 'Granatowy Volkswagen Golf V Tour widziany od tyłu i z prawej strony'
      : isC3
        ? 'Citroën C3 I w widoku trzy czwarte od przodu'
        : 'Biała Almera N16 widziana od przodu i od strony kierowcy',
  },
  {
    id: 'cabin',
    label: 'Kabina',
    view: 'Kabina',
    alt: isC3 ? 'Kokpit C3 z cyfrowym prędkościomierzem i ręczną skrzynią' : 'Kokpit z kierownicą po lewej, analogowymi zegarami i ręczną skrzynią',
  },
  {
    id: 'engine',
    label: 'Silnik',
    view: 'Komora silnika',
    alt: 'Otwarta komora silnika ' + vehicle.engine + ' z widocznym dolotem i akumulatorem',
  },
  {
    id: 'chassis',
    label: 'Podwozie',
    view: 'Podwozie',
    alt: 'Widok od spodu na zawieszenie, osłonę termiczną, wydech i zbiornik paliwa',
  },
  ...(isC3 ? [{
    id: 'rear',
    label: 'Tył',
    view: 'Tył',
    alt: 'Citroën C3 I w widoku trzy czwarte od tyłu',
  }] as const : []),
] as const

type DialogName = 'Źródła i założenia' | 'Sterowanie' | 'Jak to działa' | 'Studio'
function Dialog({
  name,
  close,
  show,
  topic,
  inspect,
  parts = [],
}: {
  inspect?: (view: View) => void
  name: DialogName
  topic: number
  close: () => void
  show: (s: string) => void
  parts?: Viewer['parts']
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const [index, setIndex] = useState(0)
  const frame = frames[index]
  const image = './' + vehicle.asset + '-' + frame.id + '.webp'
  const studio = name === 'Studio'
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog
      aria-label={name}
      className={studio ? 'gallery' : undefined}
      onKeyDown={(e) => {
        if (!studio || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return
        e.preventDefault()
        const next = (index + (e.key === 'ArrowRight' ? 1 : -1) + frames.length) % frames.length
        setIndex(next)
        ref.current?.querySelectorAll<HTMLButtonElement>('.frames button')[next].focus()
      }}
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="dialogBody">
        <header>
          <h2>{studio ? vehicleName : name}</h2>
          {studio && (
            <a href={image} download aria-label="Pobierz render" title="Pobierz render">
              <Download />
            </a>
          )}
          <button aria-label="Zamknij" onClick={close}>
            <X />
          </button>
        </header>
        {studio ? (
          <>
            <a
              className="print"
              href={image}
              target="_blank"
              rel="noreferrer"
              title="Otwórz w pełnej rozdzielczości"
            >
              <img
                key={image}
                src={image}
                alt={frame.alt}
                width={index ? 2240 : 3200}
                height={index ? 1400 : 2000}
              />
              <Maximize />
            </a>
            <div className="frames" role="group" aria-label="Ujęcia studyjne">
              {frames.map(({ id, label }, i) => (
                <button key={id} aria-pressed={i === index} onClick={() => setIndex(i)}>
                  {label}
                </button>
              ))}
            </div>
            <footer>
              <span aria-live="polite">
                {isC3 || isGolf ? 'Render 3D' : 'Render 3D · ' + (index ? '2240 × 1400' : '3200 × 2000')}
                <small>Rekonstrukcja przybliżona</small>
              </span>
              {inspect && (
                <button onClick={() => inspect(frame.view)}>
                  <Box />
                  Otwórz w 3D
                </button>
              )}
            </footer>
          </>
        ) : name === 'Jak to działa' ? (
          <Lessons show={show} initialTopic={topic} parts={parts.map(({ name }) => name)} />
        ) : name === 'Sterowanie' ? (
          <>
            <h3>Obracanie i zbliżenie</h3>
            <p>
              Przeciągnij jednym palcem lub lewym przyciskiem myszy. Zbliż dwoma palcami lub kółkiem myszy.
              Przesuń obraz dwoma palcami lub prawym przyciskiem. Przycisk 360° obraca model do chwili, gdy
              dotkniesz widoku lub zatrzymasz obrót.
            </p>
            <h3>Wybór części</h3>
            <p>
              Najedź na część, aby odczytać nazwę. Kliknij model lub wybierz element z katalogu. Klawisz /
              otwiera wyszukiwarkę. Wybierz „Izoluj”, aby zobaczyć samą część. Widok możesz zmienić w menu
              kamery nad samochodem.
            </p>
            <h3>Rozkładanie i otwieranie</h3>
            <p>
              Przesuń suwak dla całego auta lub wybierz układ i rozłóż go osobno. Przyciski pod modelem
              otwierają panele nadwozia. Pojedyncze drzwi otworzysz w ich szczegółach.
            </p>
            <p>Po ustawieniu fokusu na modelu użyj strzałek, + i −. Klawisz R przywraca widok początkowy.</p>
          </>
        ) : isGolf ? (
          <>
            <h3>Przyjęty wariant</h3>
            <p>
              Volkswagen Golf V Tour z 2007 r. Granatowy, pięciodrzwiowy hatchback z przednim napędem
              i pięciobiegową skrzynią ręczną. Benzynowy silnik 1.6 MPI ma moc 102 KM i pośredni
              wtrysk paliwa do kanałów dolotowych.
            </p>
            <h3>Model edukacyjny</h3>
            <p>
              Geometria, wyposażenie kabiny i rozmieszczenie detali są przybliżone.
              Do napraw użyj dokumentacji właściwej dla VIN.
            </p>
            <a href={golfHistory} target="_blank" rel="noreferrer">
              Volkswagen Newsroom · Golf V <ArrowUpRight />
            </a>
            <a href={petrolGuide} target="_blank" rel="noreferrer">
              U.S. DOE · działanie silnika benzynowego <ArrowUpRight />
            </a>
          </>
        ) : isC3 ? (
          <>
            <h3>Przyjęty wariant</h3>
            <p>
              Citroën C3 pierwszej generacji przed modernizacją, z lat 2002–2005. Pięciodrzwiowy
              hatchback z silnikiem wysokoprężnym 1.4 HDi 68 KM, przednim napędem i pięciobiegową
              skrzynią ręczną.
            </p>
            <h3>Model edukacyjny</h3>
            <p>
              Rekonstrukcja poglądowa. Geometria, wyposażenie kabiny i rozmieszczenie detali
              są przybliżone. Do napraw użyj dokumentacji właściwej dla VIN.
            </p>
            <a href={c3Specs} target="_blank" rel="noreferrer">
              Auto-Data · dane 1.4 HDi 68 KM <ArrowUpRight />
            </a>
            <a href={c3Origins} target="_blank" rel="noreferrer">
              Citroën Origins · zdjęcia i historia C3 <ArrowUpRight />
            </a>
            <a href={dieselGuide} target="_blank" rel="noreferrer">
              U.S. DOE · zasady działania diesla <ArrowUpRight />
            </a>
          </>
        ) : (
          <>
            <h3>Przyjęty wariant</h3>
            <p>
              Nissan Almera II N16, rok 2002, diesel 2.2. Przyjęto europejskiego pięciodrzwiowego hatchbacka
              sprzed modernizacji, kierownicę po lewej, silnik YD22DDT 110 KM, przedni napęd i ręczną skrzynię
              5-biegową. Dokładna odmiana wymaga weryfikacji po VIN lub zdjęciach auta.
            </p>
            <h3>Model edukacyjny</h3>
            <p>
              Autorska rekonstrukcja 3D. Proporcje oparto na wymiarach katalogowych i fotografiach. Kolor,
              felgi i tapicerka są umowne. Kształty, przebieg przewodów, ustawienie podzespołów i ruch przy
              rozkładaniu są przybliżone. Do napraw użyj dokumentacji właściwej dla VIN.
            </p>
            <a href={specs} target="_blank" rel="noreferrer">
              Auto-Data · wymiary, wersja i zdjęcia <ArrowUpRight />
            </a>
            <a href={chapter('gi#page=43')} target="_blank" rel="noreferrer">
              GI-43 · wymiary hatchbacka, ogumienie i rozstaw kół <ArrowUpRight />
            </a>
            <a href="https://www.youtube.com/watch?v=XOJd3ZuTbk4&t=44s" target="_blank" rel="noreferrer">
              Test Drive Hero · nadwozie i wnętrze N16 1.5 z 2001 r. <ArrowUpRight />
            </a>
            <a href="https://www.youtube.com/watch?v=DJ9gs_lfV0U" target="_blank" rel="noreferrer">
              Test Drive Hero · przód i kokpit sedana 2.2 Di z 2002 r. <ArrowUpRight />
            </a>
            <a
              href="https://www.km77.com/coches/nissan/almera/2000/5-puertas/luxury/almera-22di-luxury-5p-grupo-largo/imagenes"
              target="_blank"
              rel="noreferrer"
            >
              Nissan w km77 · kabina i nadwozie 2.2 Di Luxury z lat 2000–2001 <ArrowUpRight />
            </a>
            <a href={interior} target="_blank" rel="noreferrer">
              Autozine · wygląd kabiny N16, wersja 1.5 <ArrowUpRight />
            </a>
            <a href="https://www.ebay.com/itm/235105586523" target="_blank" rel="noreferrer">
              Zdjęcie komory · YD22DDT 110 KM, 2002 <ArrowUpRight />
            </a>
            <a
              href="https://ambiponto.com/en/detalhe/130585/parts/rear-axle-with-discs-nissan-almera-ii-sedan-2000-2001-2002-2003-2004-2005-2006-2007-2008-2009-2010-2011-2012-2013-2014-2015-2016-2017-2018-2019-2020-2021-2022-2023-2024-2025"
              target="_blank"
              rel="noreferrer"
            >
              Ambiponto · tylna belka N16, porównanie z sedanem <ArrowUpRight />
            </a>
            <a
              href="https://www.b-parts.com/auto-parts/vehicle/nissan-almera-ii-hatchback-n16-22-di-2000-950599"
              target="_blank"
              rel="noreferrer"
            >
              B-Parts · katalog części wersji 2.2 Di <ArrowUpRight />
            </a>
            <a
              href="https://afdc.energy.gov/vehicles/how-do-diesel-cars-work"
              target="_blank"
              rel="noreferrer"
            >
              U.S. DOE · zasady działania diesla <ArrowUpRight />
            </a>
            <h3>Instrukcja serwisowa N16 z 2001 r.</h3>
            <p>
              Rysunki zespołów z tej samej generacji. Dla silnika wykorzystano sekcje YD. Wyposażenie i
              warianty części mogły się różnić.
            </p>
            {Object.entries(publications).map(([id, title]) => (
              <a key={id} href={chapter(id)} target="_blank" rel="noreferrer">
                {id.toUpperCase()} · {title} <ArrowUpRight />
              </a>
            ))}
          </>
        )}
      </div>
    </dialog>
  )
}

export default function App() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const hoverLabel = useRef<HTMLSpanElement>(null)
  const api = useRef<Viewer | null>(null)
  const [parts, setParts] = useState<Viewer['parts']>([])
  const [settings, set] = useState(initial)
  const [query, search] = useState('')
  const [topic, setTopic] = useState(0)
  const [modal, dialog] = useState<DialogName | null>(() => (location.hash === '#studio' ? 'Studio' : null))
  function closeDialog() {
    if (location.hash === '#studio') history.replaceState(null, '', location.pathname + location.search)
    dialog(null)
  }
  useEffect(() => {
    function onHash() {
      if (location.hash === '#studio') dialog('Studio')
      else dialog((current) => (current === 'Studio' ? null : current))
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
  const [drawer, openDrawer] = useState(false)
  const [full, expand] = useState(false)
  const [view, setView] = useState<View>('Perspektywa')
  const [spinning, spin] = useState(false)
  const searchBox = useRef<HTMLInputElement>(null)
  const [failure, fail] = useState<'asset' | 'viewer' | null>(null)
  const { system, opened, spread, selected, isolated, xray } = settings
  const active = parts.find((p) => p.name === selected)
  const related = active && lessonFor(active)
  const filtered = parts.filter((p) =>
    query ? matchQuery(p.name + ' ' + p.system, query) : p.system === system,
  )
  function change(values: Partial<Settings>) {
    set((current) => ({ ...current, ...values }))
  }
  function select(name: string | null) {
    set((current) => ({
      ...current,
      selected: name,
      isolated: false,
      xray: false,
      system: current.xray ? null : current.system,
    }))
    if (isolated || xray) setView('Perspektywa')
    openDrawer(!!name)
    if (name) expand(false)
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (modal || e.target instanceof HTMLInputElement || e.metaKey || e.altKey || e.ctrlKey) return
      if (e.key === '/') {
        e.preventDefault()
        spin(false)
        expand(false)
        openDrawer(true)
        set((current) => ({ ...current, selected: null, isolated: false, xray: false }))
        requestAnimationFrame(() => searchBox.current?.focus())
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [modal])
  useEffect(() => api.current?.spin(spinning && !modal), [spinning, modal])
  const selectFromCanvas = useEffectEvent(select)
  const connect = useEffectEvent((shell?: Group) => {
    const current = viewer(canvas.current!, selectFromCanvas, hoverLabel.current!, shell)
    api.current = current
    current.apply(settings)
    if (view !== 'Perspektywa') current.fit(view)
    current.spin(spinning && !modal)
    setParts(current.parts)
  })
  useEffect(() => {
    const controller = new AbortController()
    function start(shell?: Group) {
      try {
        connect(shell)
      } catch (error) {
        if (!api.current && shell) disposeShell(shell)
        api.current?.dispose()
        api.current = null
        console.error(error)
        fail('viewer')
      }
    }
    async function loadShell() {
      const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js')
      if (controller.signal.aborted) return
      const file = vehicle.asset + '.glb'
      const url = new URL('./' + file, location.href)
      const response = await fetch(url, { signal: controller.signal })
      if (!response.ok || response.headers.get('content-type')?.includes('text/html'))
        throw new Error('Nie udało się pobrać modelu ' + file + ' (' + response.status + ')')
      const data = await response.arrayBuffer()
      if (controller.signal.aborted) return
      const { scene } = await new GLTFLoader().parseAsync(data, new URL('.', url).href)
      if (isGolf) scene.userData.vehicle = 'golf'
      if (controller.signal.aborted) disposeShell(scene)
      else start(scene)
    }
    if (isC3 || isGolf)
      void loadShell().catch((error: unknown) => {
        if (controller.signal.aborted) return
        console.error(error)
        fail('asset')
      })
    else start()
    return () => {
      controller.abort()
      api.current?.dispose()
      api.current = null
    }
  }, [])
  useEffect(() => api.current?.apply(settings), [settings])
  function choose(next: System | null) {
    spin(false)
    set({ ...initial, system: next })
    search('')
    setView('Perspektywa')
    openDrawer(false)
    api.current?.fit('Perspektywa')
  }
  function toggle(names: string[]) {
    const allOpen = names.every((n) => opened.includes(n))
    change({
      opened: allOpen ? opened.filter((n) => !names.includes(n)) : [...new Set([...opened, ...names])],
    })
  }
  function slide(value: number) {
    spin(false)
    if (view === 'Kabina' || view === 'Komora silnika' || isolated || xray) setView('Perspektywa')
    change({ isolated: false, xray: false, spread: value })
  }
  function angle(v: View) {
    spin(false)
    if (v === 'Kabina' || v === 'Komora silnika') {
      const state = { ...initial, opened: v === 'Kabina' ? [] : ['Maska'] }
      set(state)
      api.current?.apply(state)
      search('')
      openDrawer(false)
    }
    api.current?.fit(v)
    setView(v)
  }
  function browse(name: string) {
    spin(false)
    const p = parts.find((p) => p.name === name)
    if (!p) return
    set({ ...initial, system: p.system, selected: name, isolated: true })
    search('')
    setView('Perspektywa')
    dialog(null)
    openDrawer(true)
  }
  function navBack() {
    if (active) {
      change({ isolated: false, xray: false, selected: null })
      if (isolated || xray) setView('Perspektywa')
    } else if (query) search('')
    else choose(null)
  }
  if (failure)
    return (
      <main className="still">
        <VehicleSwitch />
        <h1>{vehicleName}</h1>
        <button onClick={() => dialog('Studio')}>
          <img src={'./' + vehicle.asset + '-studio.webp'} alt={frames[0].alt} />
          <span>
            <Images /> Obejrzyj rendery w Studio
          </span>
        </button>
        <p role="status">
          {failure === 'asset'
            ? 'Nie udało się wczytać modelu 3D. Odśwież stronę, aby spróbować ponownie.'
            : 'Nie udało się uruchomić modelu 3D. Sprawdź obsługę WebGL 2 i akcelerację sprzętową.'}
        </p>
        {isGolf && (
          <div className="stillLinks">
            <button onClick={() => dialog('Jak to działa')}><PlayCircle /> Jak to działa</button>
            <button onClick={() => dialog('Źródła i założenia')}><BookOpen /> Źródła</button>
          </div>
        )}
        {modal && <Dialog name={modal} close={closeDialog} topic={topic} show={browse} />}
      </main>
    )
  const sidebar = (
    <aside className={drawer ? 'shown' : ''}>
      <div className="catalog">
        <div className="catalogHead">
          {(active || system || query) && (
            <button aria-label="Wstecz" onClick={navBack}>
              <ArrowLeft />
            </button>
          )}
          <h2>{active ? 'Szczegóły części' : query ? 'Wyniki' : system || 'Katalog części'}</h2>
          {!active && <small>{query || system ? filtered.length : parts.length}</small>}
          <button className="closeDrawer" aria-label="Zwiń katalog" onClick={() => openDrawer(false)}>
            <X />
          </button>
        </div>
        {!active && (
          <label className="search">
            <Search />
            <input
              placeholder="Szukaj części…"
              ref={searchBox}
              aria-label="Szukaj części"
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  search('')
                  searchBox.current?.blur()
                }
              }}
              value={query}
              onChange={(e) => search(e.target.value)}
            />
            {!query && <kbd aria-hidden="true">/</kbd>}
            {query && (
              <button aria-label="Wyczyść" onClick={() => search('')}>
                <X />
              </button>
            )}
          </label>
        )}
        <div className="items" key={selected || system || 'all'}>
          {active ? (
            <div className="details">
              <span className="eyebrow">{active.system}</span>
              <h2>{active.name}</h2>
              <p>{active.description}</p>
              <button
                className="primary"
                onClick={() => {
                  change({ isolated: !isolated, xray: false })
                  setView('Perspektywa')
                  openDrawer(false)
                }}
              >
                <Focus />
                {isolated ? 'Pokaż w zespole' : 'Izoluj część'}
              </button>
              <button
                className="secondary"
                aria-pressed={xray}
                onClick={() => {
                  change({ xray: !xray, isolated: false, opened: [], spread: 0 })
                  setView('Perspektywa')
                  openDrawer(false)
                }}
              >
                <Scan />
                {xray ? 'Wyłącz prześwietlenie' : 'Położenie w aucie'}
              </button>
              {active.hinge && !isolated && !xray && (
                <button className="secondary" onClick={() => toggle([active.name])}>
                  {opened.includes(active.name) ? 'Zamknij' : 'Otwórz'} element
                </button>
              )}
              {related !== undefined && (
                <button
                  className="secondary"
                  onClick={() => {
                    setTopic(related)
                    dialog('Jak to działa')
                  }}
                >
                  <PlayCircle />
                  Zasada działania
                </button>
              )}
              <h4>Pewność odwzorowania</h4>
              <p>{confidence(active)}</p>
              <h4>{isC3 || isGolf ? 'Dane samochodu' : 'Źródło'}</h4>
              <a target="_blank" rel="noreferrer" href={isGolf ? golfHistory : isC3 ? c3Specs : chapter(active.source)}>
                {isGolf ? 'Volkswagen Newsroom · Golf V' : isC3 ? 'Auto-Data · dane Citroëna C3 1.4 HDi' : 'N16 · ' + sourceName(active.source)} <ArrowUpRight />
              </a>
              {active.system === 'Nadwozie' && !isGolf && (
                <a target="_blank" rel="noreferrer" href={isC3 ? c3Origins : specs}>
                  Zdjęcia nadwozia <ArrowUpRight />
                </a>
              )}
            </div>
          ) : system || query ? (
            <>
              {!filtered.length && <p>Brak części o takiej nazwie.</p>}
              {filtered.map((p) => (
                <button
                  key={p.name}
                  className="partRow"
                  onClick={() => (query ? browse(p.name) : select(p.name))}
                >
                  <span>{p.name}</span>
                  <ChevronRight />
                </button>
              ))}
            </>
          ) : (
            <>
              <button className="row chosen" onClick={() => choose(null)}>
                <Thumbnail index={0} />
                Cały samochód <Check />
              </button>
              {systems.map((s, i) => (
                <button className="row" key={s} onClick={() => choose(s)}>
                  <Thumbnail index={i + 1} />
                  {s}
                  <ChevronRight />
                </button>
              ))}
            </>
          )}
        </div>
      </div>
      <div className="explosion">
        <div>
          <Layers />
          <strong>Rozłożenie</strong>
          <output>{Math.round(spread * 100)}%</output>
        </div>
        <input
          type="range"
          min="0"
          max="100"
          aria-label="Rozłożenie"
          value={Math.round(spread * 100)}
          onChange={(e) => slide(Number(e.target.value) / 100)}
          style={{
            background:
              'linear-gradient(to right,var(--accent) ' + spread * 100 + '%,#dedfe2 ' + spread * 100 + '%)',
          }}
        />
        <div>
          <button onClick={() => slide(0)}>Złóż</button>
          <button onClick={() => slide(1)}>Rozłóż</button>
        </div>
      </div>
    </aside>
  )
  return (
    <main
      className={full ? 'full' : ''}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && !modal && !(e.target instanceof HTMLInputElement)) {
          expand(false)
          spin(false)
          openDrawer(false)
        }
      }}
    >
      <header className="toolbar">
        <div className="brand">
          <img src="./favicon.svg" alt="" />
          zegarek<span>.tech</span>
        </div>
        <VehicleSwitch />
        <nav>
          <button className="selected" onClick={() => choose(null)}>
            <Box />
            Model 3D
          </button>
          <button
            aria-haspopup="dialog"
            onClick={() => {
              history.replaceState(null, '', '#studio')
              dialog('Studio')
            }}
          >
            <Images />
            Studio
          </button>
          <button
            onClick={() => {
              setTopic(0)
              dialog('Jak to działa')
            }}
          >
            <PlayCircle />
            Jak to działa
          </button>
        </nav>
        <div className="links">
          <button aria-label="Źródła i założenia" onClick={() => dialog('Źródła i założenia')}>
            <BookOpen />
            <span>Źródła</span>
          </button>
          <button aria-label="Sterowanie" title="Sterowanie" onClick={() => dialog('Sterowanie')}>
            <CircleHelp />
            <span>Sterowanie</span>
          </button>
        </div>
      </header>
      <section className="work">
        {sidebar}
        <section
          className={
            'studio ' +
            (view === 'Kabina' || view === 'Komora silnika' ? 'inside ' : '') +
            (isolated || xray ? 'focus' : '')
          }
        >
          <canvas
            aria-label={isGolf ? 'Interaktywny model 3D Volkswagena Golfa V' : isC3 ? 'Interaktywny model 3D Citroëna C3' : 'Interaktywny model 3D Almery'}
            tabIndex={0}
            onPointerDown={() => spin(false)}
            onWheel={() => spin(false)}
            ref={canvas}
            onKeyDown={(e) => {
              spin(false)
              if (e.key === '+' || e.key === '=') api.current?.zoom(0.83)
              if (e.key === '-') api.current?.zoom(1.2)
              if (e.key.toLowerCase() === 'r') choose(null)
              if (e.key.startsWith('Arrow')) {
                e.preventDefault()
                api.current?.rotate(e.key)
              }
            }}
          />
          <span ref={hoverLabel} className="partHint" aria-hidden="true" hidden />
          {!parts.length && <div className="loading" role="status">Przygotowuję model 3D…</div>}
          <div className="title">
            <div>
              <h1>{isolated || xray ? selected : system || vehicle.name}</h1>
              {!isolated && !system && !xray && <span>{vehicle.generation}</span>}
            </div>
            <p>
              {system || isolated ? vehicleName : vehicle.years}
              <i />
              <span className="engineLabel">{vehicle.engine}{isGolf && ' · benzyna'}</span>
              <i />
              {vehicle.power}
              <i />5 drzwi
            </p>
          </div>
          <label className="camera">
            <Camera />
            <span>{view}</span>
            <ChevronDown />
            <select aria-label="Widok kamery" value={view} onChange={(e) => angle(e.target.value as View)}>
              {Object.keys(views).map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
          <div className="rail">
            <div>
              <button title="Przybliż" aria-label="Przybliż" onClick={() => api.current?.zoom(0.81)}>
                <Plus />
              </button>
              <button title="Oddal" aria-label="Oddal" onClick={() => api.current?.zoom(1.22)}>
                <Minus />
              </button>
            </div>
            <div>
              <button title="Przywróć widok" aria-label="Przywróć widok" onClick={() => choose(null)}>
                <RotateCcw />
              </button>
              <button
                title="Powiększ widok"
                aria-label="Powiększ widok"
                aria-pressed={full}
                onClick={() => expand(!full)}
              >
                {full ? <Scan /> : <Maximize />}
              </button>
            </div>
          </div>
          {view !== 'Kabina' && view !== 'Komora silnika' && (
            <button
              aria-label="Automatyczny obrót"
              aria-pressed={spinning}
              className="spin"
              title="Automatyczny obrót"
              onClick={() => {
                if (!spinning && view !== 'Perspektywa') angle('Perspektywa')
                spin((v) => !v)
              }}
            >
              {spinning ? <Pause /> : <Rotate3D />}360°
            </button>
          )}
          <div className="bottom">
            <div className="openers">
              {(!system || system === 'Nadwozie') &&
              !isolated &&
              !xray &&
              view !== 'Kabina' &&
              view !== 'Komora silnika' ? (
                joints.map((joint) => {
                  const names = parts.filter((p) => p.hinge?.joint === joint).map((p) => p.name)
                  return (
                    <button
                      key={joint}
                      aria-pressed={!!names.length && names.every((n) => opened.includes(n))}
                      onClick={() => toggle(names)}
                    >
                      <PanelIcon joint={joint} />
                      {joint}
                    </button>
                  )
                })
              ) : (
                <button onClick={() => choose(null)}>
                  <ArrowLeft />
                  Cały samochód
                </button>
              )}
            </div>
            <div className="hints">
              <span>
                <Move3d />
                Przeciągnij, aby obrócić
              </span>
              <i />
              <span>
                <Mouse />
                Przewiń, aby przybliżyć
              </span>
            </div>
          </div>
        </section>
        <button className="openDrawer" onClick={() => openDrawer(true)}>
          <Menu />
          {active ? 'Szczegóły części' : system || 'Katalog części'}
          <ChevronRight />
        </button>
      </section>
      {modal && (
        <Dialog
          topic={topic}
          name={modal}
          close={closeDialog}
          show={browse}
          parts={parts}
          inspect={parts.length ? (v) => {
            closeDialog()
            choose(null)
            angle(v)
          } : undefined}
        />
      )}
    </main>
  )
}
