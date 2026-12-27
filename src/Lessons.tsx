import { useState } from 'react'
import { ArrowUpRight, Pause, Play, Box } from 'lucide-react'
import { chapter } from './sources.ts'
import Cycle3D from './Cycle3D.tsx'
import { ratios, finalDrive, wheelSpeed } from './transmission.ts'
import { c3Specs, dieselGuide, golfHistory, isC3, isGolf, petrolGuide } from './vehicle.ts'
import './lessons.css'

const lessons = [
  {
    name: 'Diesel',
    part: 'Tłok i korbowód 1',
    source: 'em#page=159',
    facts:
      'Kolejność pracy cylindrów YD22DDT to 1–3–4–2. Widok od strony wydechu pokazuje uproszczone pary zaworów. Obróć widok myszą lub palcem.',
    phases: [
      ['Dolot', 'Tłok schodzi w dół. Przez otwarty zawór do cylindra napływa powietrze.'],
      ['Sprężanie', 'Oba zawory są zamknięte. Tłok idzie w górę i ogrzewa powietrze przez sprężanie.'],
      [
        'Praca',
        'Pod koniec sprężania wtryskiwacz rozpyla paliwo. W gorącym powietrzu następuje samozapłon. Gazy pchają tłok w dół.',
      ],
      ['Wydech', 'Zawór wydechowy otwiera się, a tłok wypycha spaliny w stronę turbiny.'],
    ],
  },
  {
    name: 'Turbo',
    part: 'Turbosprężarka',
    source: 'em',
    facts: 'Dokumentacja YD pokazuje połączenie turbosprężarki z kolektorem wydechowym.',
    phases: [
      ['Turbina', 'Gorące spaliny z silnika wprawiają w ruch łopatki turbiny po czerwonej stronie.'],
      [
        'Wspólny wał',
        'Wał przekazuje obrót z turbiny do wirnika sprężarki. Strumienie spalin i powietrza pozostają rozdzielone.',
      ],
      [
        'Sprężarka',
        'Sprężarka zwiększa ciśnienie powietrza w dolocie. Dzięki temu do cylindra może trafić więcej tlenu.',
      ],
    ],
  },
  {
    name: 'Napęd',
    part: 'Mechanizm różnicowy',
    source: 'mt#page=131',
    facts:
      'Przyjęta wersja ma przedni napęd i skrzynię RS5F50A. Obliczenie zakłada jazdę prosto i włączone sprzęgło bez poślizgu.',
    phases: [
      ['Sprzęgło', 'Przy zwolnionym pedale sprzęgło przenosi moment z wału silnika do skrzyni.'],
      ['Skrzynia', 'Koła zębate zmieniają przełożenie. Niski bieg pozwala uzyskać większy moment na kołach.'],
      [
        'Półosie',
        'Mechanizm różnicowy przekazuje napęd do półosi. Na zakręcie zewnętrzne koło pokonuje dłuższą drogę i obraca się szybciej.',
      ],
    ],
  },
  {
    name: 'Chłodzenie',
    part: 'Chłodnica cieczy',
    source: 'lc',
    facts: 'Rysunek przedstawia duży obieg cieczy po otwarciu termostatu. Układ YD opisuje sekcja LC.',
    phases: [
      ['Odbiór ciepła', 'Płyn opływa gorące ścianki silnika. Pompa utrzymuje jego przepływ.'],
      [
        'Termostat',
        'Po rozgrzaniu silnika termostat otwiera drogę do chłodnicy. Czerwony przewód pokazuje cieplejszy płyn.',
      ],
      [
        'Powrót',
        'Powietrze odbiera ciepło z chłodnicy. Schłodzony płyn wraca do silnika niebieskim przewodem.',
      ],
    ],
  },
  {
    name: 'Hamulce',
    part: 'Zacisk i klocki · przód · lewa strona',
    source: 'br',
    facts:
      'Dla wersji 110 KM przyjęto przednie tarcze wentylowane. Rysunek pokazuje przekrój hamulca tarczowego.',
    phases: [
      ['Ciśnienie', 'Naciśnięcie pedału powoduje wzrost ciśnienia płynu w pompie i przewodach.'],
      [
        'Docisk',
        'Tłoczek przesuwa klocek. W zacisku pływającym reakcja przesuwa także korpus, dociskając drugi klocek.',
      ],
      [
        'Tarcie',
        'Klocki ściskają obracającą się tarczę. Tarcie spowalnia koło i zamienia energię ruchu w ciepło.',
      ],
      ['Zwolnienie', 'Po puszczeniu pedału ciśnienie spada. Klocki przestają ściskać tarczę.'],
    ],
  },
]
const c3Facts = [
  '1.4 HDi to czterocylindrowy diesel z bezpośrednim wtryskiem common rail. Animacja pokazuje pracę czterech tłoków. Opis faz dotyczy pierwszego cylindra.',
  'Turbosprężarka w 1.4 HDi wykorzystuje energię przepływu spalin do sprężania powietrza w dolocie.',
  'Ręczna skrzynia ma pięć biegów i przekazuje moment na przednią oś. Obliczenie niżej używa przykładowych przełożeń.',
  'Schemat pokazuje duży obieg cieczy po otwarciu termostatu. Kształt przewodów jest umowny.',
  'Z przodu C3 1.4 HDi ma hamulce tarczowe, a z tyłu bębnowe. Schemat pokazuje docisk klocków do tarczy.',
]
const golfCycle = {
  name: 'Benzyna',
  part: 'Tłok i korbowód 1',
  source: petrolGuide,
  facts: 'Czterocylindrowy silnik 1.6 MPI ma pośredni wtrysk benzyny. Każdy cylinder ma własny wtryskiwacz w kanale dolotowym.',
  phases: [
    ['Dolot', 'Wtryskiwacz podaje benzynę do kanału dolotowego. Opadający tłok zasysa mieszankę przez otwarty zawór.'],
    ['Sprężanie', 'Tłok idzie w górę i spręża mieszankę. Oba zawory są zamknięte.'],
    ['Praca', 'Pod koniec sprężania iskra świecy zapala mieszankę. Rozprężające się gazy pchają tłok w dół.'],
    ['Wydech', 'Otwiera się zawór wydechowy, a tłok wypycha spaliny do układu wydechowego.'],
  ],
}
const golfFacts = [
  golfCycle.facts,
  '',
  'Pięciobiegowa skrzynia ręczna przekazuje napęd na przednią oś. Obliczenie niżej używa przykładowych przełożeń.',
  'Po otwarciu termostatu płyn przepływa przez chłodnicę. Wentylator wspomaga przepływ powietrza przy małej prędkości.',
  'Golf V ma hamulce tarczowe na obu osiach. Schemat pokazuje docisk klocków do tarczy.',
]
const exampleRatios = isC3 || isGolf
const gearRatios = exampleRatios ? [3.5, 2, 1.4, 1, 0.8] : ratios
const axleRatio = exampleRatios ? 4 : finalDrive
const red = '#d92730',
  blue = '#2175bb',
  dark = '#343e50'
function Rotor({ x, y, color }: { x: number; y: number; color: string }) {
  return (
    <g transform={'translate(' + x + ' ' + y + ')'}>
      <circle r="49" fill="#fff" stroke={dark} strokeWidth="9" />
      <g className="rotor">
        {Array.from({ length: 9 }, (_, i) => (
          <path
            key={i}
            d="M-5 0Q-12 -26 0 -41L13 -37Q4 -25 6 0Z"
            fill={color}
            transform={'rotate(' + i * 40 + ')'}
          />
        ))}
      </g>
      <circle r="9" fill={dark} />
    </g>
  )
}
function Transmission({ gear, setGear }: { gear: number; setGear: (gear: number) => void }) {
  const pl = (n: number) => n.toFixed(3).replace('.', ',')
  return (
    <section className="gearbox" aria-label="Przełożenia skrzyni">
      <div>
        <strong>Bieg</strong>
        {gearRatios.map((_, i) => (
          <button key={i} aria-pressed={gear === i + 1} onClick={() => setGear(i + 1)}>
            {i + 1}
          </button>
        ))}
      </div>
      <p aria-live="polite">
        Przy 2000 obr./min silnika koła wykonują około{' '}
        <strong>{Math.round(exampleRatios ? 2000 / (gearRatios[gear - 1] * axleRatio) : wheelSpeed(2000, gear))} obr./min</strong>.
      </p>
      <small>
        Przełożenie biegu {pl(gearRatios[gear - 1])} × przekładnia główna {pl(axleRatio)}
      </small>
    </section>
  )
}
function Diagram({ topic, step, gear }: { topic: number; step: number; gear: number }) {
  if (topic === 1)
    return (
      <>
        <path d="M136 94H324" stroke={step === 1 ? red : dark} strokeWidth="12" />
        <Rotor x={126} y={94} color={red} />
        <Rotor x={334} y={94} color={blue} />
        <path stroke={red} className="flow" d="M14 90H65M126 32V16H44" />
        <path stroke={blue} className="flow" d="M448 90H394M334 32V16H420" />
        <text x="126" y="169">
          Spaliny
        </text>
        <text x="334" y="169">
          Powietrze
        </text>
      </>
    )
  if (topic === 2)
    return (
      <>
        <path stroke={dark} strokeWidth="12" d="M62 88H388M364 40V143" />
        <path
          className="flow"
          stroke={red}
          d={['M63 88H141', 'M151 88H260', 'M249 88H364V40M364 88V143'][step]}
        />
        <rect x="27" y="56" width="68" height="64" rx="9" fill={dark} />
        <text x="61" y="93" style={{ fill: 'white' }}>
          Silnik
        </text>
        <path stroke={step === 0 ? red : dark} strokeWidth="9" d="M134 56v64m15-64v64" />
        <g transform="translate(233 89)">
          <g className="rotor" style={{ animationDuration: gearRatios[gear - 1] * 1.65 + 's' }}>
            <circle r="39" fill="#fff" stroke={dark} strokeWidth="8" />
            {Array.from({ length: 16 }, (_, i) => (
              <rect
                key={i}
                x="-5"
                y="-49"
                width="10"
                height="9"
                rx="1"
                fill={dark}
                transform={'rotate(' + 22.5 * i + ')'}
              />
            ))}
            {Array.from({ length: 6 }, (_, i) => (
              <circle
                key={i}
                cy="-23"
                r="7"
                fill={step === 1 ? red : '#8e98a4'}
                transform={'rotate(' + i * 60 + ')'}
              />
            ))}
            <circle r="10" fill={dark} />
          </g>
        </g>
        <circle cx="364" cy="88" r="19" fill={step === 2 ? red : dark} />
        {[22, 133].map((y) => (
          <g key={y}>
            <rect x="321" y={y} width="87" height="26" rx="7" fill={dark} />
            <path
              d={'M327 ' + (y + 13) + 'h75'}
              className="flow"
              stroke="white"
              style={{ animationDuration: gearRatios[gear - 1] * 0.54 + 's' }}
            />
          </g>
        ))}
        <text x="122" y="153">
          Sprzęgło
        </text>
        <text x="233" y="162">
          Skrzynia
        </text>
      </>
    )
  if (topic === 3)
    return (
      <>
        <path className="flow" d="M119 62V29H352V65" stroke={red} />
        <path className="flow" d="M352 119V158H119V119" stroke={blue} />
        <rect x="56" y="49" width="126" height="85" rx="9" fill={dark} />
        <text x="119" y="97" style={{ fill: 'white' }}>
          Silnik
        </text>
        <circle cx="232" cy="29" r="11" fill={step === 1 ? red : dark} />
        <text x="232" y="62">
          Termostat
        </text>
        <rect x="288" y="49" width="126" height="85" rx="6" fill={dark} />
        {Array.from({ length: 9 }, (_, i) => (
          <path key={i} stroke="#8995a8" strokeWidth="6" d={'M' + (299 + i * 13) + ' 52v79'} />
        ))}
        <rect x="296" y="77" width="110" height="28" fill={dark} />
        <text x="351" y="96" style={{ fill: 'white' }}>
          Chłodnica
        </text>
      </>
    )
  return (
    <>
      <path d="M30 90H135V32H325V126" fill="none" stroke={dark} strokeWidth="18" />
      <path className="flow" d="M30 90H149" stroke={step === 3 ? '#aab0bb' : blue} />
      <rect x="217" y="51" width="26" height="128" fill={step === 2 ? red : '#8b929e'} />
      {[0, 1].map((i) => (
        <rect
          key={i}
          className="travel"
          x={i ? 277 : 151}
          y="61"
          width="32"
          height="67"
          rx="5"
          fill={dark}
          transform={'translate(' + (step === 1 || step === 2 ? (i ? -34 : 34) : 0) + ' 0)'}
        />
      ))}
      <text x="62" y="66">
        Płyn
      </text>
      <text x="230" y="17">
        Zacisk
      </text>
      <path d="M159 141L171 121M286 141L231 126" fill="none" stroke={dark} />
      <text x="159" y="155">
        Klocek
      </text>
      <text x="301" y="155">
        Tarcza
      </text>
    </>
  )
}

export default function Lessons({
  show,
  initialTopic,
  parts,
}: {
  show: (name: string) => void
  initialTopic: number
  parts: string[]
}) {
  const [topic, choose] = useState(initialTopic)
  const [gear, setGear] = useState(1)
  const [step, go] = useState(0)
  const [running, play] = useState(false)
  const lesson = isGolf && topic === 0 ? golfCycle : lessons[topic]
  const count = lesson.phases.length
  return (
    <div className={'lesson ' + (running ? 'playing' : '')}>
      <div className="topics">
        {lessons.map(({ name }, i) => isGolf && i === 1 ? null : (
          <button
            key={name}
            aria-pressed={i === topic}
            onClick={() => {
              choose(i)
              go(0)
              play(false)
            }}
          >
            {isGolf && i === 0 ? golfCycle.name : name}
          </button>
        ))}
      </div>
      {topic === 0 ? (
        <Cycle3D step={step} running={running} sparkIgnition={isGolf} />
      ) : (
        <svg className="diagram" viewBox="0 0 460 185" aria-label={'Schemat poglądowy · ' + lesson.name}>
          <Diagram topic={topic} step={step} gear={gear} />
        </svg>
      )}
      <div className="stages">
        <button className="primary" aria-label={running ? 'Pauza' : 'Odtwórz'} onClick={() => play(!running)}>
          {running ? <Pause /> : <Play />}
        </button>
        {lesson.phases.map(([label], i) => (
          <button
            key={label}
            aria-label={label}
            aria-pressed={step === i}
            onClick={() => {
              go(i)
              play(false)
            }}
          >
            {i + 1}
          </button>
        ))}
        {running && <span key={step} onAnimationEnd={() => go((step + 1) % count)} />}
      </div>
      <h3>
        {topic === 0 ? 'Cylinder 1 · ' : ''}
        {lesson.phases[step][0]}
      </h3>
      <p>{lesson.phases[step][1]}</p>
      {topic === 2 && <Transmission gear={gear} setGear={setGear} />}
      <p>
        <strong>{isGolf ? 'Golf V Tour · ' : isC3 ? 'Citroën C3 I · ' : 'Almera N16 · '}</strong>
        {isGolf ? golfFacts[topic] : isC3 ? c3Facts[topic] : lesson.facts}
      </p>
      <a
        href={
          isGolf ? (topic === 0 ? petrolGuide : golfHistory)
            : isC3 ? (topic === 0 || topic === 1 ? dieselGuide : c3Specs)
            : chapter(lesson.source)
        }
        target="_blank"
        rel="noreferrer"
      >
        {isGolf
          ? (topic === 0 ? 'U.S. DOE · działanie silnika benzynowego' : 'Volkswagen Newsroom · Golf V')
          : isC3
          ? (topic === 0 || topic === 1 ? 'U.S. DOE · działanie diesla' : 'Auto-Data · dane C3 1.4 HDi')
          : 'Instrukcja N16 · ' + lesson.source.split('#')[0].toUpperCase()} <ArrowUpRight />
      </a>
      {(!(isC3 || isGolf) || parts.includes(lesson.part)) && (
        <button className="secondary" onClick={() => show(lesson.part)}>
          <Box />
          Zobacz w 3D
        </button>
      )}
    </div>
  )
}
