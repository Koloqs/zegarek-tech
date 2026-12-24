import { useEffect, useEffectEvent, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowUpRight,
  Armchair,
  BookOpen,
  Box,
  CarFront,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Cog,
  Disc3,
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
import { systems, type System, type Joint } from './model.ts'
import { viewer, views, type Viewer, type View, type Settings } from './viewer.ts'
import { specs, interior, chapter, publications, matchQuery, sourceName } from './sources.ts'
import Lessons from './Lessons.tsx'

const initial: Settings = {
  system: null,
  selected: null,
  opened: [],
  spread: 0,
  isolated: false,
  xray: false,
}
const joints: Joint[] = ['Maska', 'Drzwi', 'Bagażnik']
const paths: Record<string, string> = {
  'Paliwo i wydech': 'M3 21h11M5 21V4h8v17M6 10h6m2 3h2v4a2 2 0 0 0 4 0V7l-3-3m3 7h-2V6',
  Silnik: 'M2 9v8m0-4h3m0-5h3l2-3h6v3h3v3h2V9h2v9h-2v-2h-2v3H9l-3-3H5V8ZM9 2h7m-3 0v3',
  Zawieszenie: 'M8 3h8m-4 0v3m-5 2 10-2m-10 5 10-2m-10 5 10-2m-10 5 10-2m-5 2v4m-4 0h8',
  Nadwozie:
    'M3 17h1m4 0h8m4 0h2v-5l-3-1-3-5H8l-4 5-2 2v4h1Zm3 2a2 2 0 1 0 0-4 2 2 0 1 0 0 4Zm12 0a2 2 0 1 0 0-4 2 2 0 1 0 0 4ZM5 11h14m-7-5v5',
  Maska: 'M2 6l6 5 4-5h5l4 6v5H3v-4h5m-2 5v1m12-1v1M9 11h10',
  Drzwi: 'M4 20V10l5-6h10v16H4Zm0-10h15m-5 4h2',
  Bagażnik: 'M22 4l-5 7h3l2 3v3H2v-5l4-1 4-5h6l1 5H6m0 7v1m12-1v1',
}
function SymbolIcon({ name }: { name: string }) {
  if (paths[name])
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d={paths[name]} />
      </svg>
    )
  const Icon = name === 'Napęd' ? Cog : name === 'Hamulce' ? Disc3 : name === 'Wnętrze' ? Armchair : CarFront
  return <Icon />
}
function lessonFor(part: Viewer['parts'][number]) {
  if (part.system === 'Napęd') return 2
  if (part.system === 'Hamulce') return 4
  if (part.system !== 'Silnik') return
  if (/cieczy|chłodnic|Termostat|wyrównawczy/.test(part.name)) return 3
  if (/Turbosprężarka|Kolektor|powietrza/.test(part.name)) return 1
  if (/Tłok|Wał|Głowica|Blok|Wtryskiwacze/.test(part.name)) return 0
}
function confidence(part: Viewer['parts'][number]) {
  if (part.system === 'Nadwozie') return 'Średnia · proporcje na podstawie zdjęć.'
  if (part.system === 'Wnętrze') return 'Niska · wyposażenie dobrano orientacyjnie.'
  if (/Przewody|Wiązka|Pasek|Łańcuchy|Wałki|wydechowa/.test(part.name))
    return 'Niska · układ schematyczny, bez dokładnej trasy lub wymiarów.'
  return 'Średnia · funkcja według dokumentacji N16, geometria i położenie przybliżone.'
}
type DialogName = 'Źródła i założenia' | 'Sterowanie' | 'Jak to działa'
function Dialog({
  name,
  close,
  show,
  topic,
}: {
  name: DialogName
  topic: number
  close: () => void
  show: (s: string) => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog
      aria-label={name}
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="dialogBody">
        <header>
          <h2>{name}</h2>
          <button aria-label="Zamknij" onClick={close}>
            <X />
          </button>
        </header>
        {name === 'Jak to działa' ? (
          <Lessons show={show} initialTopic={topic} />
        ) : name === 'Sterowanie' ? (
          <>
            <h3>Obracanie i zbliżenie</h3>
            <p>
              Przeciągnij jednym palcem lub lewym przyciskiem myszy. Zbliż dwoma palcami lub kółkiem myszy.
              Przesuń obraz dwoma palcami lub prawym przyciskiem.
            </p>
            <h3>Wybór części</h3>
            <p>
              Kliknij model lub wybierz element z katalogu. Wybierz „Izoluj”, aby zobaczyć samą część. Widok
              możesz zmienić w menu kamery nad samochodem.
            </p>
            <h3>Rozkładanie i otwieranie</h3>
            <p>
              Przesuń suwak dla całego auta lub wybierz układ i rozłóż go osobno. Przyciski pod modelem
              otwierają panele nadwozia. Pojedyncze drzwi otworzysz w ich szczegółach.
            </p>
            <p>Po ustawieniu fokusu na modelu użyj strzałek, + i −. Klawisz R przywraca widok początkowy.</p>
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
  const api = useRef<Viewer | null>(null)
  const [parts, setParts] = useState<Viewer['parts']>([])
  const [settings, set] = useState(initial)
  const [query, search] = useState('')
  const [topic, setTopic] = useState(0)
  const [modal, dialog] = useState<DialogName | null>(null)
  const [drawer, openDrawer] = useState(false)
  const [full, expand] = useState(false)
  const [view, setView] = useState<View>('Perspektywa')
  const [failed, fail] = useState(false)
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
  const selectFromCanvas = useEffectEvent(select)
  useEffect(() => {
    try {
      const current = viewer(canvas.current!, selectFromCanvas)
      api.current = current
      setParts(current.parts)
      return () => current.dispose()
    } catch (error) {
      console.error(error)
      fail(true)
    }
  }, [])
  useEffect(() => api.current?.apply(settings), [settings])
  function choose(next: System | null) {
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
    if (view === 'Kabina' || view === 'Komora silnika' || isolated || xray) setView('Perspektywa')
    change({ isolated: false, xray: false, spread: value })
  }
  function angle(v: View) {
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
              aria-label="Szukaj części"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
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
              <h4>Źródło</h4>
              <a target="_blank" rel="noreferrer" href={chapter(active.source)}>
                N16 · {sourceName(active.source)} <ArrowUpRight />
              </a>
              {active.system === 'Nadwozie' && (
                <a target="_blank" rel="noreferrer" href={specs}>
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
                <CarFront />
                Cały samochód
              </button>
              {systems.map((s) => (
                <button className="row" key={s} onClick={() => choose(s)}>
                  <SymbolIcon name={s} />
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
        if (e.key === 'Escape' && !modal) expand(false)
      }}
    >
      <header className="toolbar">
        <div className="brand">
          <img src="./favicon.svg" alt="" />
          zegarek<span>.tech</span>
        </div>
        <nav>
          <button className="selected" onClick={() => choose(null)}>
            <Box />
            Model 3D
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
            aria-label="Interaktywny model 3D Almery"
            tabIndex={0}
            ref={canvas}
            onKeyDown={(e) => {
              if (e.key === '+' || e.key === '=') api.current?.zoom(0.83)
              if (e.key === '-') api.current?.zoom(1.2)
              if (e.key.toLowerCase() === 'r') choose(null)
              if (e.key.startsWith('Arrow')) {
                e.preventDefault()
                api.current?.rotate(e.key)
              }
            }}
          />
          {(!parts.length || failed) && (
            <div className="loading">
              {failed
                ? 'Do wyświetlenia auta potrzebny jest WebGL 2. Włącz akcelerację sprzętową i odśwież stronę.'
                : 'Przygotowuję model 3D…'}
            </div>
          )}
          <div className="title">
            <div>
              <h1>{isolated || xray ? selected : system || 'Nissan Almera'}</h1>
              {!isolated && !system && !xray && <span>N16</span>}
            </div>
            <p>
              {system || isolated ? 'Nissan Almera N16' : '2002'}
              <i />
              2.2 Di
              <i />
              110 KM
              <i />5 drzwi
            </p>
          </div>
          <label className="camera">
            <Box />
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
                      <SymbolIcon name={joint} />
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
      {modal && <Dialog topic={topic} name={modal} close={() => dialog(null)} show={browse} />}
    </main>
  )
}
