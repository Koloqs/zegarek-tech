import { useEffect, useState } from 'react'
import { ArrowUpRight, CalendarDays, Check, ChevronRight, ExternalLink, Info, MapPin, ShieldCheck, Sparkles, UserRound } from 'lucide-react'
import './App.css'

const SOURCE_URL = 'https://speed.zgora.pl/sulechow/egzamin_word.php'

const categories = [
  { value: 'B', label: 'B', description: 'samochód osobowy' },
  { value: 'B+E', label: 'B+E', description: 'zespół pojazdów' },
  { value: 'A', label: 'A', description: 'motocykl' },
  { value: 'C', label: 'C', description: 'pojazd ciężarowy' },
]

type ExamSlot = { date: string | null; dateLabel: string; practical: number | null; theory: number | null; note: string }
type ExamData = { source: string; sourceUrl: string; checkedAt: string; status: 'ok' | 'no-data' | 'stale' | 'unavailable'; slots: ExamSlot[]; notice: string }

const emptyExamData: ExamData = { source: 'SPEED Zielona Góra', sourceUrl: SOURCE_URL, checkedAt: '', status: 'unavailable', slots: [], notice: 'Ładowanie publicznego źródła.' }

function todayValue() {
  const today = new Date()
  const offset = today.getTimezoneOffset() * 60_000
  return new Date(today.getTime() - offset).toISOString().slice(0, 10)
}

function formatDate(value: string) {
  if (!value) return 'wybierz datę'
  return new Intl.DateTimeFormat('pl-PL', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(`${value}T12:00:00`))
}

function App() {
  const [category, setCategory] = useState('B')
  const [startDate, setStartDate] = useState(todayValue)
  const [isReady, setIsReady] = useState(false)
  const [examData, setExamData] = useState<ExamData>(emptyExamData)
  const selectedCategory = categories.find((item) => item.value === category) ?? categories[0]

  useEffect(() => {
    fetch(`${import.meta.env.BASE_URL}exam-data.json?refresh=${Date.now()}`)
      .then((response) => response.json() as Promise<ExamData>)
      .then(setExamData)
      .catch(() => setExamData({ ...emptyExamData, status: 'unavailable', notice: 'Nie udało się odczytać publicznego źródła.' }))
  }, [])

  const nextSlot = examData.slots.find((slot) => slot.date && slot.date >= startDate && (slot.practical === null || slot.practical > 0))
  const checkedLabel = examData.checkedAt ? new Intl.DateTimeFormat('pl-PL', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }).format(new Date(examData.checkedAt)) : 'w trakcie odczytu'

  return (
    <main className="app-shell">
      <header className="topbar" aria-label="Nagłówek strony">
        <a className="brand" href="/" aria-label="Terminy Tomaszowo"><span className="brand-mark" aria-hidden="true"><Sparkles size={15} strokeWidth={2.4} /></span><span>terminy<span className="brand-dot">.</span>tech</span></a>
        <nav className="topbar-nav" aria-label="Główna nawigacja"><a href="#sprawdz">Sprawdź termin</a><a href="#informacje">Informacje</a></nav>
        <div className="topbar-place"><MapPin size={15} /> Żagań / Tomaszowo</div>
        <div className="profile-mark" title="Panel kandydata"><UserRound size={18} /></div>
      </header>

      <section className="exam-hero" id="sprawdz" aria-labelledby="hero-title">
        <div className="hero-copy">
          <div className="status-line"><span className={`status-dot ${examData.status === 'ok' ? 'is-live' : ''}`} /> Publiczne dane orientacyjne</div>
          <p className="eyebrow">WORD Zielona Góra · Tomaszowo</p>
          <h1 id="hero-title">Znajdź swój<br /><em>termin.</em></h1>
          <p className="hero-lead">Sprawdź najbliższy dostępny termin egzaminu praktycznego bez błądzenia po stronach.</p>
          <div className="hero-note"><ShieldCheck size={17} /><span>Terminy odczytujemy z publicznej strony <strong>SPEED Zielona Góra</strong>. Sprawdzenie nie wymaga logowania.</span></div>
        </div>
        <div className="hero-visual" aria-label="Panel kandydata i ustawienia wyszukiwania">
          <img src="/mikolaj-plachta.png" alt="Zdjęcie profilowe" /><div className="visual-wash" />
          <div className="visual-caption"><span>TWÓJ PANEL</span><strong>Gotowy do drogi</strong></div>
          <div className="visual-stamp"><Check size={16} /><span>bezpieczny<br />dostęp</span></div>
        </div>
      </section>

      <section className="search-section" aria-labelledby="search-title">
        <div className="section-kicker"><span>01</span><span>Ustaw kryteria</span></div>
        <div className="search-layout">
          <div className="search-intro"><h2 id="search-title">Najbliższy<br />możliwy termin</h2><p>Wybierz kategorię i dzień, a panel pokaże najwcześniejszy termin opublikowany w publicznym źródle.</p></div>
          <div className="search-form-wrap">
            <form className="search-form" onSubmit={(event) => { event.preventDefault(); setIsReady(true) }}>
              <fieldset><legend>Kategoria prawa jazdy</legend><div className="category-grid">
                {categories.map((item) => <label className={`category-option ${category === item.value ? 'is-selected' : ''}`} key={item.value}><input type="radio" name="category" value={item.value} checked={category === item.value} onChange={(event) => setCategory(event.target.value)} /><span className="category-letter">{item.label}</span><span className="category-description">{item.description}</span>{category === item.value && <Check className="category-check" size={16} aria-hidden="true" />}</label>)}
              </div></fieldset>
              <div className="form-row">
                <label className="date-field"><span>Od kiedy szukać?</span><span className="date-input-wrap"><CalendarDays size={18} /><input type="date" value={startDate} min={todayValue()} onChange={(event) => setStartDate(event.target.value)} /></span></label>
                <div className="location-field"><span>Miejsce egzaminu</span><strong><MapPin size={18} /> Żagań / Tomaszowo</strong><small>ODTJ Tomaszowo · ul. Leśna 20</small></div>
              </div>
              <div className="form-actions"><button className="secondary-button" type="submit">Ustaw kryteria <Check size={17} /></button><a className="primary-button" href={SOURCE_URL} target="_blank" rel="noreferrer">Otwórz źródło <ExternalLink size={17} /></a></div>
            </form>
            <div className={`availability-state ${nextSlot ? 'is-ready' : ''}`} aria-live="polite"><div className="state-icon"><CalendarDays size={20} /></div><div><span>{nextSlot ? `Najbliższy publiczny odczyt · kat. ${selectedCategory.label}` : isReady ? `Kryteria zapisane · od ${formatDate(startDate)}` : 'Podgląd publicznej dostępności'}</span><strong>{nextSlot ? nextSlot.dateLabel : examData.status === 'no-data' ? 'Źródło nie publikuje teraz terminów' : 'Odczyt danych w toku'}</strong><small>{nextSlot ? `${nextSlot.practical === null ? 'Dostępny wpis' : `${nextSlot.practical} wolnych miejsc praktycznych`} · sprawdzono ${checkedLabel}` : `${examData.notice} Sprawdź również opis źródła.`}</small></div><a className="state-link" href={SOURCE_URL} target="_blank" rel="noreferrer" aria-label="Otwórz źródło danych"><ChevronRight className="state-arrow" size={20} /></a></div>
          </div>
        </div>
      </section>

      <section className="steps-section" id="informacje" aria-labelledby="steps-title">
        <div className="section-kicker"><span>02</span><span>Trzy krótkie kroki</span></div>
        <div className="steps-heading"><h2 id="steps-title">Od odczytu<br />do decyzji.</h2><p>To zestawienie jest orientacyjne. Gdy znajdziesz interesujący termin, otwórz źródło i potwierdź go bezpośrednio u operatora.</p></div>
        <div className="steps-grid"><article className="step-card"><span className="step-number">01</span><h3>Ustaw kryteria</h3><p>Wybierz kategorię i początkową datę wyszukiwania.</p></article><article className="step-card is-dark"><span className="step-number">02</span><h3>Porównaj dane</h3><p>Panel pokazuje najwcześniejszy wpis znaleziony w publicznym źródle.</p></article><article className="step-card"><span className="step-number">03</span><h3>Potwierdź termin</h3><p>Otwórz źródło i sprawdź, czy miejsce jest nadal dostępne.</p></article></div>
      </section>

      <footer className="site-footer"><div><span className="footer-label">Miejsce egzaminu</span><strong>ODTJ Tomaszowo</strong><span>ul. Leśna 20 · 68-114 Tomaszowo</span></div><a href={SOURCE_URL} target="_blank" rel="noreferrer">Źródło danych SPEED <ArrowUpRight size={16} /></a><div className="footer-disclaimer"><Info size={16} /><span>Dane są orientacyjne i mogą zniknąć po aktualizacji strony źródłowej.</span></div></footer>
    </main>
  )
}

export default App
