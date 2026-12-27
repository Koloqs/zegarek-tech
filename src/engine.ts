import { paint, sides, type Builder, type Point } from './model.ts'

export function engine(b: Builder, variant: boolean | 'golf' = false) {
  const c3 = variant === true
  const golf = variant === 'golf'
  const { box, oval, cylinder, ring, pipe, black, trim, steel, alloy, chrome, gold, red, pale, amber } =
    b
  const part: Builder['part'] = (system, name, description, source, ...placement) =>
    b.part(system, name, description, c3 ? 'c3' : source, ...placement)
  part(
    'Silnik',
    'Blok silnika',
    golf
      ? 'Benzynowy 1.6 MPI o mocy 102 KM (75 kW) ma pojemność 1595 cm³. Cztery cylindry są ustawione w rzędzie, a silnik zamontowano poprzecznie.'
      : c3
      ? 'Poprzeczny diesel 1.4 HDi (DV4TD) o mocy 68 KM ma cztery cylindry w jednym rzędzie i pojemność 1398 cm³.'
      : 'Mieści cztery cylindry w jednym rzędzie i podpiera wał korbowy. W tej wersji zespół jest ustawiony poprzecznie.',
    'em',
    [0, 0, -0.08],
  )
  for (const s of sides) box(steel, [-1.31 + s * 0.094, 0.488, -0.12], [0.054, 0.259, 0.491])
  for (const z of [-0.36, -0.24, -0.12, 0, 0.12]) box(steel, [-1.31, 0.488, z], [0.18, 0.258, 0.019])
  for (const s of sides)
    for (let i = 0; i < 7; i++) {
      box(steel, [-1.31 + s * 0.119, 0.487, -0.328 + i * 0.07], [0.021, 0.239, 0.014], 0.003)
      cylinder(alloy, [-1.31 + s * 0.125, 0.573, -0.328 + i * 0.07], 0.011, 0.023, 'x', 6)
    }
  for (let i = 0; i < 4; i++) ring(chrome, [-1.31, 0.617, -0.3 + i * 0.12], 0.05, 0.011, 'y')
  for (let i = 0; i < 4; i++) {
    const z = -0.3 + i * 0.12
    part(
      'Silnik',
      'Tłok i korbowód ' + (i + 1),
      golf
        ? 'Tłok spręża mieszankę benzyny i powietrza. Po zapłonie od iskry spaliny naciskają na tłok, który przez korbowód obraca wał.'
        : 'Tłok spręża powietrze. Po zapłonie naciska na korbowód, który przekazuje siłę na wał.',
      'em',
      [-0.27, 0.23, (i - 1.5) * 0.064],
    )
    const h = i === 0 || i === 3 ? 0.58 : 0.486
    cylinder(alloy, [-1.31, h, z], 0.043, 0.067)
    for (const dy of [0.005, 0.014, 0.023]) ring(trim, [-1.31, h + dy, z], 0.042, 0.0015, 'y')
    cylinder(trim, [-1.31, h + 0.033, z], 0.024, 0.002)
    cylinder(steel, [-1.31, h - 0.014, z], 0.009, 0.085, 'z')
    box(steel, [-1.31, h - 0.096, z], [0.023, 0.136, 0.021])
    ring(alloy, [-1.31, h - 0.166, z], 0.024, 0.007)
  }
  part(
    'Silnik',
    'Wał korbowy',
    'Zamienia ruch tłoków na obrót przekazywany przez koło zamachowe do sprzęgła.',
    'em',
    [-0.25, -0.32, -0.12],
  )
  cylinder(chrome, [-1.31, 0.367, -0.12], 0.024, 0.57, 'z')
  for (let i = 0; i < 4; i++) {
    const z = -0.3 + i * 0.12,
      offset = i === 0 || i === 3 ? 0.047 : -0.047
    for (const s of sides) oval(steel, [-1.31, 0.367 + offset / 2, z + s * 0.026], [0.041, 0.066, 0.014])
    cylinder(chrome, [-1.31, 0.367 + offset, z], 0.019, 0.05, 'z')
  }
  part(
    'Silnik',
    'Miska olejowa',
    'Zbiera olej spływający z silnika. Pompa ponownie kieruje go do punktów smarowania.',
    'em',
    [0, -0.51, 0],
  )
  box(black, [-1.31, 0.295, -0.12], [0.287, 0.119, 0.497], 0.042)
  box(steel, [-1.31, 0.35, -0.12], [0.303, 0.017, 0.508])
  for (const s of sides) {
    box(trim, [-1.31 + s * 0.126, 0.253, -0.12], [0.021, 0.023, 0.404])
    for (let i = 0; i < 5; i++) {
      const z = -0.302 + i * 0.092
      cylinder(steel, [-1.31 + s * 0.12, 0.239, z], 0.009, 0.014, 'y', 6)
      box(trim, [-1.31, 0.237, z], [0.205, 0.014, 0.019])
    }
  }
  cylinder(gold, [-1.31, 0.236, -0.14], 0.016, 0.014, 'y', 6)
  part(
    'Silnik',
    'Filtr oleju',
    'Wkład wyłapuje cząstki zanieczyszczeń z oleju, zanim trafi on do smarowanych części.',
    'lc#page=32',
    [0.285, -0.288, -0.39],
  )
  box(steel, [-1.159, 0.405, -0.239], [0.136, 0.068, 0.106], 0.012)
  cylinder(black, [-1.116, 0.332, -0.239], 0.045, 0.108)
  ring(steel, [-1.116, 0.381, -0.239], 0.046, 0.004, 'y')
  cylinder(steel, [-1.116, 0.274, -0.239], 0.015, 0.014, 'y', 6)
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6
    cylinder(trim, [-1.116 + 0.044 * Math.sin(a), 0.324, -0.239 + 0.044 * Math.cos(a)], 0.003, 0.067)
  }
  part(
    'Silnik',
    'Głowica cylindrów',
    golf
      ? 'Aluminiowa głowica ma po jednym zaworze dolotowym i wydechowym na cylinder. Oba obsługuje wspólny wałek rozrządu.'
      : c3
      ? 'Głowica 1.4 HDi ma po jednym zaworze dolotowym i wydechowym na cylinder. Oba obsługuje wspólny wałek rozrządu.'
      : 'Zamyka cylindry od góry. Kanały i zawory sterują wymianą powietrza i spalin.',
    'em',
    [0, 0.47, -0.08],
  )
  box(alloy, [-1.31, 0.665, -0.118], [0.286, 0.094, 0.515], 0.019)
  for (let i = 0; i < 4; i++) {
    const z = -0.3 + i * 0.12
    for (const s of sides) {
      cylinder(steel, [-1.31 + s * 0.086, 0.712, z], 0.013, 0.018, 'y', 6)
      cylinder(black, [-1.31 + s * 0.145, 0.668, z], 0.035, 0.037, 'x')
    }
  }
  if (golf) {
    golfTiming(b)
    golfCover(b)
  } else if (c3) {
    hdiTiming(b)
    hdiCover(b)
  } else {
    nissanTiming(b)
    nissanCover(b)
  }
  part(
    'Silnik',
    'Bagnet oleju',
    'Pozwala sprawdzić poziom oleju w misce silnika.',
    'lc',
    [-0.41, 0.289, -0.466],
  )
  pipe(alloy, 0.003, [
    [-1.366, 0.285, -0.247],
    [-1.445, 0.383, -0.344],
    [-1.465, 0.714, -0.342],
  ])
  ring(amber, [-1.465, 0.73, -0.342], 0.019, 0.005, 'x')
  if (golf) golfInjection(b)
  else if (c3) hdiInjection(b)
  else nissanInjection(b)
  if (golf) {
    golfIntake(b)
  } else {
    part(
      'Silnik',
      'Kolektor dolotowy',
      'Rozdziela powietrze pomiędzy cztery kanały dolotowe w głowicy.',
      'em',
      [0.395, 0.426, -0.291],
    )
    for (let i = 0; i < 4; i++) {
      const z = -0.3 + 0.12 * i
      pipe(alloy, 0.021, [
        [-1.18, 0.67, z],
        [-1.115, 0.672, z],
        [-1.059, 0.74, z],
      ])
    }
    for (const z of [-0.369, -0.352, 0.091, 0.113]) {
      ring(steel, [-1.061, 0.74, z], 0.046, 0.004)
      cylinder(steel, [-1.061, 0.788, z], 0.007, 0.009, 'y', 6)
    }
    for (const x of [-1.256, -1.28, -1.411]) {
      const z = x < -1.4 ? 0.207 : 0.221
      ring(steel, [x, 0.786, z], 0.037, 0.003, 'x')
    }
    for (let i = 0; i < 4; i++) {
      const z = -0.292 + 0.104 * i
      box(b.casting, [-1.129, 0.746, z], [0.079, 0.037, 0.038], 0.013)
      cylinder(steel, [-1.139, 0.769, z], 0.013, 0.015, 'y', 6)
      ring(alloy, [-1.139, 0.768, z], 0.013, 0.002, 'y')
    }
    cylinder(b.casting, [-1.061, 0.74, -0.124], 0.046, 0.506, 'z')
    pipe(trim, 0.035, [
      [-1.061, 0.74, 0.116],
      [-1.172, 0.784, 0.219],
      [-1.516, 0.765, 0.178],
      [-1.547, 0.65, -0.045],
    ])
  }
  part(
    'Silnik',
    'Pompa cieczy chłodzącej',
    c3 || golf
      ? 'Napędzana paskiem rozrządu pompa wymusza obieg płynu przez blok i głowicę.'
      : 'Wymusza obieg płynu, który odbiera ciepło z głowicy i bloku.',
    'lc#page=39',
    [-0.051, -0.23, -0.713],
  )
  if (c3 || golf) cylinder(alloy, [-1.385, 0.49, -0.38], 0.034, 0.06, 'z')
  else {
    cylinder(alloy, [-1.308, 0.519, -0.43], 0.052, 0.065, 'z')
    cylinder(black, [-1.308, 0.519, -0.48], 0.062, 0.031, 'z')
    ring(steel, [-1.308, 0.519, -0.497], 0.051, 0.004)
    for (let j = 0; j < 3; j++)
      cylinder(
        chrome,
        [-1.308 + 0.028 * Math.cos(j * 2.094), 0.519 + 0.028 * Math.sin(j * 2.094), -0.499],
        0.007,
        0.012,
        'z',
        6,
      )
  }
  part(
    'Silnik',
    'Alternator',
    'Zamienia ruch wału na energię elektryczną. Podczas pracy silnika zasila urządzenia i ładuje akumulator.',
    'em#page=84',
    [-0.504, -0.14, -0.592],
  )
  cylinder(steel, [-1.522, 0.45, -0.387], 0.069, 0.128, 'z')
  for (const z of [-0.336, -0.43]) cylinder(alloy, [-1.522, 0.45, z], 0.071, 0.029, 'z')
  for (let i = 0; i < 18; i++) {
    const a = (i * Math.PI) / 9
    const x = -1.522 + Math.sin(a) * 0.068,
      y = 0.45 + Math.cos(a) * 0.068
    box(trim, [x, y, -0.378], [0.014, 0.005, 0.054], 0.002, [0, 0, -a])
    cylinder(steel, [-1.522 + Math.sin(a) * 0.054, 0.45 + Math.cos(a) * 0.054, -0.447], 0.005, 0.014, 'z')
  }
  cylinder(black, [-1.522, 0.45, -0.468], 0.034, 0.044, 'z')
  cylinder(chrome, [-1.522, 0.45, -0.493], 0.014, 0.017, 'z', 6)
  part(
    'Silnik',
    c3 || golf ? 'Pasek osprzętu' : 'Pasek alternatora i pompy cieczy',
    c3 || golf
      ? 'Oddzielny pasek wielorowkowy przenosi napęd z wału korbowego na alternator. Przebieg pokazano w uproszczeniu.'
      : 'Pasek przenosi obrót z koła pasowego wału na alternator i pompę cieczy. Przebieg jest schematyczny.',
    'em#page=84',
    [-0.2, 0.131, -0.886],
  )
  cylinder(trim, [-1.31, 0.367, -0.47], 0.061, 0.042, 'z')
  ring(alloy, [-1.31, 0.367, -0.491], 0.043, 0.003)
  cylinder(steel, [-1.31, 0.367, -0.495], 0.014, 0.014, 'z', 6)
  for (const z of [-0.485, -0.479, -0.473, -0.467]) {
    pipe(
      black,
      0.004,
      [
        [-1.552, 0.466, z],
        [-1.54, 0.48, z],
        [-1.33, c3 || golf ? 0.428 : 0.58, z],
        [-1.292, c3 || golf ? 0.426 : 0.58, z],
        [-1.248, c3 || golf ? 0.395 : 0.536, z],
        [-1.247, 0.362, z],
        [-1.28, 0.311, z],
        [-1.332, 0.306, z],
        [-1.546, 0.422, z],
        [-1.558, 0.45, z],
        [-1.552, 0.466, z],
      ],
      55,
    )
  }
  if (golf) {
    golfExhaustManifold(b)
  } else {
    part(
      'Silnik',
      'Turbosprężarka',
      'Spaliny obracają turbinę. Połączony z nią wirnik sprężarki tłoczy więcej powietrza do silnika.',
      'em#page=111',
      [-0.58, 0.33, -0.38],
    )
    for (const s of sides) {
      const material = s > 0 ? alloy : steel
      const z = -0.12 + s * 0.062
      b.grid(material, 52, 16, (u, v) => {
        const a = u * Math.PI * 2 + 0.72,
          angle = v * Math.PI * 2
        const section = 0.018 + 0.017 * u
        const radius = 0.058 + 0.011 * u + section * Math.cos(angle)
        return [-1.578 + radius * Math.cos(a), 0.578 + radius * Math.sin(a), z + section * Math.sin(angle)]
      })
      pipe(material, 0.031, [
        [-1.527, 0.624, z],
        [-1.551, 0.648, z],
        [-1.579, 0.677, z],
      ])
      box(material, [-1.577, 0.678, z], [0.086, 0.014, 0.078])
      cylinder(trim, [-1.577, 0.686, z], 0.024, 0.004)
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3
        cylinder(
          chrome,
          [-1.578 + 0.054 * Math.sin(a), 0.578 + 0.054 * Math.cos(a), z + 0.033 * s],
          0.006,
          0.012,
          'z',
          6,
        )
      }
      cylinder(steel, [-1.578, 0.578, -0.12 + s * 0.063], 0.048, 0.059, 'z')
      cylinder(chrome, [-1.578, 0.578, -0.12 + s * 0.1], 0.042, 0.029, 'z')
      cylinder(black, [-1.578, 0.578, -0.12 + s * 0.119], 0.032, 0.012, 'z')
      for (let i = 0; i < 11; i++)
        b.grid(alloy, 6, 3, (u, v) => {
          const angle = (i * Math.PI * 2) / 11 + u * 0.623 + v * 0.097
          const radius = 0.007 + u * 0.025
          return [
            -1.578 + Math.sin(angle) * radius,
            0.578 + Math.cos(angle) * radius,
            z + s * (0.063 + 0.007 * v),
          ]
        })
      cylinder(gold, [-1.578, 0.578, z + s * 0.068], 0.008, 0.018, 'z', 6)
    }
    cylinder(steel, [-1.675, 0.579, -0.126], 0.026, 0.117, 'z')
    ring(alloy, [-1.675, 0.579, -0.117], 0.027, 0.003)
    pipe(chrome, 0.005, [
      [-1.675, 0.578, -0.17],
      [-1.675, 0.649, -0.184],
      [-1.581, 0.673, -0.184],
    ])
    cylinder(trim, [-1.578, 0.578, -0.12], 0.037, 0.117, 'z')
    part(
      'Silnik',
      'Kolektor wydechowy',
      'Zbiera spaliny z cylindrów i kieruje je do turbiny.',
      'em',
      [-0.48, 0.06, -0.2],
    )
    for (let i = 0; i < 4; i++)
      pipe(steel, 0.023, [
        [-1.432, 0.66, -0.3 + 0.12 * i],
        [-1.495, 0.673, -0.3 + 0.12 * i],
        [-1.55, 0.648, -0.18],
      ])
    part(
      'Silnik',
      'Filtr i przewód powietrza',
      'Zatrzymuje pył na drodze powietrza do sprężarki.',
      'em',
      [-0.29, 0.34, 0.69],
    )
    box(trim, [-1.33, 0.743, 0.475], [0.251, 0.012, 0.229])
    for (const s of sides) {
      for (const x of [-1.391, -1.26]) {
        box(steel, [x, 0.749, 0.475 + s * 0.111], [0.023, 0.035, 0.008])
        box(trim, [x, 0.764, 0.475 + s * 0.104], [0.029, 0.008, 0.022])
      }
    }
    for (const z of [0.09, 0.289, 0.306]) {
      const band = ring(steel, [z < 0.1 ? -1.588 : -1.502, z < 0.1 ? 0.69 : 0.728, z], 0.041, 0.004)
      band.rotation.y = 0.46
    }
    box(black, [-1.33, 0.682, 0.475], [0.238, 0.168, 0.212], 0.025)
    for (let i = 0; i < 7; i++) box(trim, [-1.434 + 0.035 * i, 0.769, 0.475], [0.017, 0.015, 0.166])
    pipe(trim, 0.039, [
      [-1.397, 0.727, 0.416],
      [-1.497, 0.729, 0.305],
      [-1.587, 0.692, 0.092],
      [-1.578, 0.578, 0.015],
    ])
    for (const z of [0.094, 0.105, 0.283, 0.292]) {
      const x = z < 0.2 ? -1.587 : -1.512
      const h = z < 0.2 ? 0.692 : 0.728
      ring(steel, [x, h, z], 0.04, 0.004).rotation.y = 0.42
      box(alloy, [x, h + 0.042, z], [0.023, 0.009, 0.011])
    }
    for (let i = 0; i < 9; i++)
      ring(black, [-1.582 + i * 0.008, 0.696 + 0.004 * i, 0.113 + i * 0.02], 0.041, 0.006).rotation.y = 0.42
  }
  part(
    'Silnik',
    'Chłodnica cieczy',
    'Oddaje ciepło z płynu do powietrza przepływającego przez cienkie kanały i żebra.',
    'lc',
    [-0.77, 0.12, 0],
  )
  if (!c3 && !golf) {
    cylinder(steel, [-1.813, 0.731, 0], 0.035, 0.023)
    cylinder(b.amber, [-1.813, 0.745, 0], 0.024, 0.006)
    ring(alloy, [-1.813, 0.745, 0], 0.028, 0.003, 'y')
    b.badge('HOT', [-1.813, 0.749, 0], [0, 0.013, 0.033], true, '#f49626', '#342316', true)
  }
  for (const [x, y, z] of [
    [-1.765, 0.713, -0.394],
    [-1.515, 0.724, -0.336],
  ]) {
    ring(steel, [x, y, z], 0.024, 0.004, 'x').rotation.z = x < -1.7 ? 0.59 : -0.22
    box(alloy, [x, y + 0.024, z], [0.012, 0.008, 0.02])
  }
  // Upper hose neck and clamps between the fan shroud and heat shield.
  pipe(
    alloy,
    0.023,
    [
      [-1.699, 0.655, -0.367],
      [-1.671, 0.68, -0.301],
      [-1.664, 0.686, -0.225],
      [-1.665, 0.686, -0.102],
      [-1.625, 0.66, -0.07],
    ],
    28,
  )
  for (const z of [-0.279, -0.128]) {
    cylinder(trim, [-1.665, 0.686, z], 0.025, 0.043, 'z')
    ring(steel, [-1.665, 0.686, z], 0.026, 0.004)
    box(alloy, [-1.665, 0.714, z], [0.019, 0.009, 0.01], 0.003)
  }
  box(trim, [-1.81, 0.499, 0], [0.067, 0.452, 1.015], 0.02)
  for (let j = 0; j < 39; j++) box(steel, [-1.81, 0.31 + j * 0.01, 0], [0.078, 0.003, 0.918], 0)
  pipe(b.rubber, 0.023, [
    [-1.803, 0.682, -0.412],
    [-1.765, 0.713, -0.394],
    [-1.706, 0.745, -0.371],
    [-1.515, 0.724, -0.336],
    [-1.425, 0.693, -0.325],
  ])
  pipe(b.rubber, 0.023, [
    [-1.81, 0.291, 0.39],
    [-1.669, 0.241, 0.414],
    [-1.52, 0.203, 0.278],
    [-1.272, 0.411, 0.13],
  ])
  part(
    'Silnik',
    c3 ? 'Wentylator chłodnicy' : 'Wentylatory chłodnicy',
    c3
      ? 'Wentylator wymusza przepływ powietrza przez chłodnicę, gdy sam pęd powietrza nie wystarcza.'
      : 'Sterownik silnika uruchamia wentylatory, aby wymusić przepływ powietrza przez chłodnicę.',
    'lc#page=42',
    [-0.577, -0.283, 0.192],
  )
  const fanRadius = c3 ? 0.198 : 0.171
  for (const z of c3 ? [0] : [-0.225, 0.225]) {
    ring(black, [-1.755, 0.49, z], fanRadius, 0.016, 'x')
    cylinder(black, [-1.755, 0.49, z], 0.047, 0.062, 'x')
    for (let i = 0; i < 7; i++)
      b.grid(trim, 10, 5, (u, v) => {
        const a = (i * Math.PI * 2) / 7 + 0.3 * u + 0.51 * v,
          r = 0.043 + (c3 ? 0.142 : 0.115) * u
        return [-1.755 + 0.022 * (v - 0.5), 0.49 + r * Math.cos(a), z + r * Math.sin(a)]
      })
  }
  part(
    'Silnik',
    'Termostat',
    'Reguluje przepływ cieczy do chłodnicy zależnie od temperatury silnika.',
    'lc#page=40',
    [-0.191, 0.12, -0.648],
  )
  cylinder(steel, [-1.42, 0.636, -0.331], 0.032, 0.077)
  ring(alloy, [-1.42, 0.657, -0.331], 0.035, 0.007, 'y')
  pipe(trim, 0.022, [
    [-1.42, 0.671, -0.331],
    [-1.429, 0.693, -0.329],
    [-1.527, 0.723, -0.341],
  ])
  part(
    'Silnik',
    'Akumulator',
    'Dostarcza energię elektryczną do rozruchu i zasila odbiorniki przy wyłączonym silniku.',
    'ec',
    [-0.49, 0.05, 0.69],
  )
  for (const z of [0.38, 0.456, 0.51, 0.61]) cylinder(trim, [-1.704, 0.733, z], 0.009, 0.005)
  for (const z of [0.376, 0.586]) {
    ring(alloy, [-1.594, 0.764, z], 0.016, 0.003, 'y')
    cylinder(steel, [-1.594, 0.764, z], 0.01, 0.009, 'y', 6)
  }
  for (const z of [0.376, 0.586]) ring(steel, [-1.594, 0.759, z], 0.02, 0.004, 'y')
  box(trim, [-1.632, 0.711, 0.481], [0.222, 0.013, 0.304])
  b.badge('12V   +', [-1.668, 0.741, 0.557], [0, 0.043, 0.096], true, '#e1e2db', '#24272f', true)
  for (let i = 0; i < 4; i++)
    cylinder(i < 2 ? amber : steel, [-1.631, 0.737, 0.524 + 0.022 * i], 0.008, 0.005, 'y', 12)
  for (const x of [-1.723, -1.541]) cylinder(alloy, [x, 0.751, 0.482], 0.008, 0.01, 'y', 6)
  box(black, [-1.632, 0.616, 0.481], [0.194, 0.211, 0.28], 0.014)
  box(golf ? black : red, [-1.632, 0.721, 0.481], [0.206, 0.026, 0.29])
  for (const s of sides) cylinder(s > 0 ? red : alloy, [-1.594, 0.746, 0.481 + s * 0.105], 0.019, 0.034)
  box(steel, [-1.632, 0.739, 0.482], [0.216, 0.017, 0.024])
  for (const z of [0.376, 0.586]) {
    box(steel, [-1.581, 0.754, z], [0.044, 0.014, 0.024])
    cylinder(alloy, [-1.573, 0.764, z], 0.009, 0.012, 'y', 6)
  }
  b.badge('12 V', [-1.607, 0.742, 0.412], [0, 0.012, 0.042], true, '#222327', '#e2e2e2', true)
  box(black, [-1.635, 0.739, 0.413], [0.125, 0.005, 0.056])
  pipe(black, 0.009, [
    [-1.594, 0.758, 0.376],
    [-1.55, 0.744, 0.377],
    [-1.499, 0.638, 0.415],
    [-1.44, 0.576, 0.478],
  ])
  pipe(red, 0.009, [
    [-1.594, 0.758, 0.586],
    [-1.479, 0.739, 0.666],
    [-1.32, 0.642, 0.65],
  ])
  part(
    'Silnik',
    'Wiązka komory silnika',
    'Łączy czujniki, sterownik i osprzęt elektryczny. Pokazano wybrane odgałęzienia.',
    'ec#page=499',
    [0.21, 0.34, 0.471],
  )
  for (let i = 0; i < 3; i++)
    pipe(black, 0.012, [
      [-1.525, 0.676, 0.655],
      [-1.38, 0.702, 0.7],
      [-0.946, 0.763, 0.668],
      [-0.862, 0.769 + i * 0.02, 0.395],
      [-0.851, 0.73 + i * 0.02, -0.358],
      [-1.062, 0.567, -0.38],
    ])
  for (let i = 0; i < 3; i++) {
    const h = 0.683 + 0.025 * i
    pipe(trim, 0.011, [
      [-1.402, 0.598, -0.414 - i * 0.018],
      [-1.17, h, -0.448 - i * 0.019],
      [-0.913, h, -0.39],
      [-0.864, h, -0.289],
      [-0.863, h, 0.371],
      [-0.947, 0.672, 0.522],
    ])
  }
  for (const z of [-0.251, 0.092, 0.291]) {
    box(steel, [-0.867, 0.706, z], [0.032, 0.084, 0.016])
    cylinder(black, [-0.867, 0.748, z], 0.005, 0.006, 'y', 6)
  }
  for (const s of sides) {
    pipe(black, 0.015, [
      [-0.99, 0.673, s * 0.51],
      [-1.144, 0.694, s * 0.471],
      [-1.352, 0.645, s * 0.475],
      [-1.472, 0.66, s * 0.581],
      [-1.696, 0.666, s * 0.647],
      [-1.76, 0.682, s * 0.581],
    ])
    for (const x of [-1.473, -1.695]) {
      box(trim, [x, 0.682, 0.64 * s], [0.067, 0.067, 0.058])
      cylinder(steel, [x, 0.716, s * 0.64], 0.014, 0.011, 'y', 6)
    }
  }
  // Sleeved branch along the timing end, with moulded plugs and locking tabs.
  pipe(
    b.rubber,
    0.014,
    [
      [-0.964, 0.683, -0.417],
      [-1.079, 0.73, -0.448],
      [-1.248, 0.742, -0.424],
      [-1.41, 0.718, -0.42],
      [-1.508, 0.673, -0.421],
      [-1.655, 0.616, -0.395],
    ],
    38,
  )
  for (const x of [-1.162, -1.368]) {
    const h = x < -1.3 ? 0.728 : 0.739
    box(black, [x, h, -0.424], [0.048, 0.038, 0.043], 0.008)
    box(steel, [x, h + 0.02, -0.424], [0.009, 0.005, 0.034], 0.002)
    pipe(trim, 0.008, [
      [x, h, -0.42],
      [x, h + 0.017, -0.397],
      [x, 0.722, -0.357],
    ])
  }
  for (const z of [-0.475, -0.457]) {
    pipe(
      steel,
      0.005,
      [
        [-0.878, 0.59, z],
        [-0.942, 0.69, z],
        [-1.017, 0.711, z],
        [-1.126, 0.685, z],
        [-1.221, 0.524, z],
      ],
      24,
    )
  }
  // Ribbed firewall pass-throughs and stamped harness clips.
  for (const z of [-0.394, 0.392]) {
    cylinder(black, [-0.848, 0.737, z], 0.047, 0.049, 'x')
    ring(trim, [-0.873, 0.737, z], 0.039, 0.005, 'x')
    pipe(b.rubber, 0.018, [
      [-0.861, 0.737, z],
      [-0.918, 0.737, z],
      [-0.961, 0.712, z * 1.12],
      [-0.991, 0.631, z * 1.19],
    ])
  }
  box(trim, [-0.951, 0.668, 0.602], [0.178, 0.092, 0.166], 0.018)
  for (let i = 0; i < 3; i++) box(black, [-0.986 + i * 0.041, 0.716, 0.602], [0.01, 0.012, 0.138])
  if (golf) {
    golfExpansionTank(b)
  } else {
    part(
      'Silnik',
      'Zbiornik wyrównawczy',
      'Przyjmuje nadmiar płynu, gdy ciecz zwiększa objętość pod wpływem ciepła.',
      'lc',
      [-0.27, 0.27, -0.78],
    )
    box(pale, [-1.594, 0.661, -0.548], [0.214, 0.139, 0.129], 0.046)
    ring(trim, [-1.59, 0.753, -0.548], 0.029, 0.003, 'y')
    box(trim, [-1.59, 0.754, -0.548], [0.01, 0.006, 0.044])
    box(b.casting, [-1.594, 0.655, -0.548], [0.218, 0.007, 0.137])
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8
      cylinder(trim, [-1.59 + 0.034 * Math.sin(a), 0.74, -0.548 + 0.034 * Math.cos(a)], 0.0025, 0.019, 'y', 6)
    }
    cylinder(black, [-1.59, 0.738, -0.548], 0.034, 0.03)
    pipe(trim, 0.011, [
      [-1.663, 0.705, -0.549],
      [-1.754, 0.731, -0.502],
      [-1.815, 0.716, -0.406],
    ])
  }
  if (golf) {
    golfIgnition(b)
  } else {
    part(
      'Paliwo i wydech',
      c3 ? 'Filtr paliwa i pompka ręczna' : 'Ręczna pompka paliwa',
      c3
        ? 'Filtr oczyszcza olej napędowy. Ręczna gruszka pomaga napełnić przewód paliwem i odpowietrzyć układ po wymianie filtra.'
        : 'Służy do wypełnienia przewodów paliwem. W układzie YD znajduje się przy filtrze, z tyłu komory silnika.',
      'ec#page=499',
      [0.287, 0.265, 0.443],
    )
    cylinder(alloy, [-1.023, 0.631, 0.242], 0.061, 0.172)
    cylinder(steel, [-1.023, 0.714, 0.242], 0.069, 0.026)
    if (c3) {
      oval(b.rubber, [-0.97, 0.738, 0.3], [0.022, 0.022, 0.047], [0, 0.42, 0])
      pipe(trim, 0.009, [[-1.023, 0.725, 0.242], [-0.99, 0.738, 0.263], [-0.97, 0.738, 0.3]])
    } else cylinder(black, [-1.023, 0.746, 0.242], 0.039, 0.042)
    for (const s of sides)
      pipe(trim, 0.009, [
        [-1.023, 0.713, 0.242 + s * 0.052],
        [-0.96, 0.68, 0.242 + s * 0.079],
        [-0.911, 0.506, 0.248 + s * 0.084],
      ])
    part(
      'Silnik',
      'Przepływomierz powietrza',
      'Mierzy ilość powietrza trafiającego do silnika. Sygnał odbiera sterownik wtrysku.',
      'ec#page=499',
      [-0.27, 0.53, 0.515],
    )
    box(black, [-1.449, 0.751, 0.36], [0.06, 0.051, 0.056], 0.007, [0, 0.6, 0])
    box(steel, [-1.449, 0.777, 0.36], [0.038, 0.006, 0.029])
    pipe(trim, 0.006, [
      [-1.449, 0.769, 0.36],
      [-1.418, 0.779, 0.304],
      [-1.238, 0.757, 0.313],
      [-1.128, 0.694, 0.36],
    ])
    part(
      'Silnik',
      'Świece żarowe',
      'Podgrzewają okolice komory spalania, ułatwiając zimny rozruch silnika wysokoprężnego.',
      'ec#page=499',
      [-0.268, 0.521, -0.545],
    )
    for (let i = 0; i < 4; i++) {
      const z = -0.3 + 0.12 * i
      cylinder(steel, [-1.434, 0.692, z], 0.007, 0.054)
      cylinder(gold, [-1.434, 0.724, z], 0.009, 0.022, 'y', 6)
    }
    box(steel, [-1.434, 0.726, -0.12], [0.012, 0.003, 0.373])
    part(
      'Silnik',
      'Osłona cieplna kolektora',
      'Ogranicza promieniowanie ciepła z gorącego układu wydechowego na osprzęt silnika.',
      'em#page=111',
      [-0.598, 0.71, -0.271],
    )
    for (const z of [-0.307, -0.021]) {
      ring(steel, [-1.48, 0.725, z], 0.014, 0.003, 'y')
      cylinder(alloy, [-1.48, 0.731, z], 0.008, 0.012, 'y', 6)
    }
    // Rolled edges around the exhaust shield, with a folded return at the nose.
    for (const z of [-0.339, 0.013]) {
      pipe(
        alloy,
        0.004,
        [
          [-1.451, 0.71, z],
          [-1.494, 0.726, z],
          [-1.534, 0.723, z],
          [-1.567, 0.681, z],
          [-1.589, 0.607, z],
        ],
        26,
      )
    }
    box(b.casting, [-1.588, 0.606, -0.163], [0.021, 0.012, 0.359], 0.005)
    b.grid(b.casting, 44, 15, (u, v) => [
      -1.451 - 0.138 * u,
      0.708 + 0.02 * Math.sin(u * Math.PI) - 0.101 * u ** 6 + 0.0025 * Math.cos(u * 29),
      -0.341 + 0.356 * v,
    ])
    for (const z of [-0.307, -0.021]) cylinder(steel, [-1.48, 0.722, z], 0.008, 0.011, 'y', 6)
  }

  part(
    'Napęd',
    'Sprzęgło i koło zamachowe',
    'Sprzęgło łączy wał silnika ze skrzynią. Rozłącza je podczas zmiany przełożenia.',
    'cl',
    [0, 0.31, 0.277],
  )
  for (let i = 0; i < 3; i++)
    cylinder([steel, trim, alloy][i], [-1.31, 0.371, 0.156 + i * 0.022], 0.117 - i * 0.008, 0.019, 'z')
  ring(chrome, [-1.31, 0.371, 0.198], 0.083, 0.01)
  for (let i = 0; i < 20; i++) {
    const angle = (i * Math.PI) / 10
    box(
      steel,
      [-1.31 + 0.048 * Math.sin(angle), 0.371 + 0.048 * Math.cos(angle), 0.212],
      [0.009, 0.055, 0.006],
      0.002,
      [0, 0, -angle],
    )
  }
  cylinder(black, [-1.31, 0.371, 0.213], 0.021, 0.009, 'z')
  for (let i = 0; i < 9; i++) {
    const angle = (i * 2 * Math.PI) / 9
    cylinder(
      steel,
      [-1.31 + 0.093 * Math.sin(angle), 0.371 + 0.093 * Math.cos(angle), 0.212],
      0.006,
      0.011,
      'z',
      6,
    )
  }
  part(
    'Napęd',
    'Skrzynia biegów',
    golf
      ? 'Pięciobiegowa skrzynia ręczna z synchronizacją biegów do przodu dopasowuje moment i prędkość obrotową przekazywane na przednie koła.'
      : c3
        ? 'Ręczna skrzynia o pięciu biegach do przodu dostosowuje prędkość i moment obrotowy przekazywany na przednie koła.'
        : 'Ręczna skrzynia o pięciu biegach do przodu zmienia stosunek prędkości i momentu. Instrukcja dla europejskiego YD22DDT wskazuje RS5F50A.',
    'mt#page=131',
    [-0.21, 0.04, 0.57],
  )
  for (let i = 0; i < 5; i++) {
    const z = 0.276 + i * 0.041
    box(b.casting, [-1.272, 0.29, z], [0.231, 0.022, 0.014])
    for (const s of sides) cylinder(steel, [-1.272 + s * 0.103, 0.279, z], 0.009, 0.015, 'y', 6)
  }
  for (const s of sides) box(alloy, [-1.272 + s * 0.058, 0.289, 0.35], [0.014, 0.029, 0.18])
  cylinder(alloy, [-1.31, 0.391, 0.244], 0.143, 0.053, 'z')
  box(steel, [-1.274, 0.388, 0.469], [0.256, 0.208, 0.082], 0.038)
  for (let i = 0; i < 5; i++) ring(steel, [-1.31, 0.391, 0.224 + i * 0.009], 0.144, 0.003)
  for (const s of sides) box(alloy, [-1.272, 0.391 + s * 0.092, 0.347], [0.221, 0.009, 0.189], 0.004)
  part(
    'Napęd',
    'Wałki i koła zębate',
    'Schemat pięciu par kół zębatych. Zmiana biegu wybiera drogę przekazywania momentu. Liczba zębów jest umowna.',
    'mt',
    [-0.27, 0.295, 0.88],
  )
  for (const s of sides) cylinder(steel, [-1.26 + s * 0.05, 0.391, 0.355], 0.017, 0.204, 'z')
  for (let i = 0; i < 5; i++) {
    const z = 0.287 + i * 0.032
    for (const s of sides) {
      const x = -1.26 + s * 0.05
      const r = 0.045 + (2 - i) * s * 0.008
      cylinder(i % 2 ? steel : alloy, [x, 0.391, z], r, 0.021, 'z')
      ring(gold, [x, 0.391, z + 0.011], r * 0.72, 0.002)
      const teeth = Math.round(r * 380)
      for (let j = 0; j < teeth; j++) {
        const angle = ((j + (s > 0 ? 0.5 : 0)) * Math.PI * 2) / teeth
        box(
          steel,
          [x + (r + 0.003) * Math.sin(angle), 0.391 + (r + 0.003) * Math.cos(angle), z],
          [0.008, 0.009, 0.019],
          0,
          [0, 0, -angle],
        )
      }
    }
  }
  part(
    'Napęd',
    'Mechanizm różnicowy',
    'Rozdziela napęd na przednie półosie. Pozwala kołom obracać się z różną prędkością na zakręcie.',
    'mt',
    [0.21, -0.35, 0.35],
  )
  oval(steel, [-1.213, 0.311, 0.22], [0.115, 0.107, 0.116])
  ring(alloy, [-1.213, 0.311, 0.22], 0.11, 0.011)
  cylinder(trim, [-1.213, 0.311, 0.22], 0.098, 0.124, 'z')
  for (let i = 0; i < 12; i++) {
    const angle = (i * Math.PI) / 6
    cylinder(
      alloy,
      [-1.213 + 0.083 * Math.sin(angle), 0.311 + 0.083 * Math.cos(angle), 0.287],
      0.008,
      0.011,
      'z',
      6,
    )
  }
  if (golf) {
    golfCatalyst(b)
  } else {
    part(
      'Paliwo i wydech',
      'Katalizator',
      'Gorące spaliny przepływają przez wkład, który przyspiesza reakcje ograniczające emisję zanieczyszczeń.',
      'em#page=109',
      [-0.605, -0.235, -0.34],
    )
    cylinder(steel, [-1.557, 0.412, -0.209], 0.072, 0.19)
    for (const s of sides) {
      b.grid(alloy, 32, 5, (u, v) => {
        const a = u * Math.PI * 2,
          r = 0.071 - 0.044 * v
        return [-1.557 + Math.cos(a) * r, 0.41 + s * (0.097 + 0.041 * v), -0.209 + Math.sin(a) * r]
      })
      cylinder(steel, [-1.557, 0.41 + s * 0.143, -0.209], 0.029, 0.05)
      ring(steel, [-1.557, 0.41 + s * 0.164, -0.209], 0.032, 0.006, 'y')
    }
    for (const h of [0.31, 0.508]) ring(chrome, [-1.557, h, -0.209], 0.073, 0.007, 'y')
  }
  part(
    'Paliwo i wydech',
    'Rura wydechowa i tłumiki',
    'Odprowadzają spaliny spod maski za samochód. Tłumiki ograniczają hałas przepływu.',
    'fe#page=28',
    [0.37, -0.63, -0.11],
  )
  pipe(
    steel,
    0.026,
    [
      golf ? [-1.065, 0.3, -0.108] : [-1.557, 0.251, -0.209],
      golf ? [-1.032, 0.212, -0.105] : [-1.54, 0.221, -0.201],
      [-1.065, 0.138, -0.035],
      [-0.934, 0.138, -0.012],
      [-0.83, 0.166, 0],
      [-0.19, 0.17, 0],
      [0.214, 0.166, 0],
      [0.301, 0.161, 0.017],
      [0.468, 0.14, 0.29],
      [0.547, 0.147, 0.352],
      [1.005, 0.154, 0.359],
      [1.16, 0.318, 0.359],
      [1.324, 0.395, 0.36],
      [1.677, 0.224, 0.36],
      [1.931, 0.19, 0.376],
      [2.035, 0.152, 0.38],
    ],
    120,
  )
  for (const x of [-0.172, 0.216]) {
    ring(steel, [x, 0.17, 0], 0.063, 0.004, 'x')
    ring(alloy, [x, 0.17, 0], 0.043, 0.006, 'x')
  }
  for (let i = 0; i < 10; i++) ring(steel, [-0.809 + 0.009 * i, 0.168, 0], 0.027, 0.004, 'x')
  for (const x of [-0.225, 0.27]) {
    cylinder(b.casting, [x, 0.17, 0], 0.036, 0.075, 'x')
    ring(steel, [x, 0.17, 0], 0.037, 0.004, 'x')
  }
  cylinder(alloy, [0.021, 0.17, 0], 0.065, 0.421, 'x')
  box(b.casting, [1.768, 0.223, 0.365], [0.4, 0.155, 0.347], 0.073)
  for (const s of sides) {
    box(steel, [1.768, 0.224, 0.365 + s * 0.172], [0.337, 0.014, 0.016])
    box(steel, [1.768 + s * 0.182, 0.223, 0.365], [0.022, 0.116, 0.305])
    pipe(steel, 0.008, [
      [1.76 + s * 0.117, 0.216, 0.531],
      [1.77 + s * 0.13, 0.217, 0.577],
      [1.77 + s * 0.13, 0.246, 0.593],
    ])
  }
  for (const s of sides) box(alloy, [1.768 + s * 0.144, 0.223, 0.365], [0.02, 0.16, 0.352])
  ring(chrome, [0.184, 0.17, 0], 0.065, 0.005, 'x')
  ring(chrome, [-0.144, 0.17, 0], 0.065, 0.005, 'x')
  cylinder(steel, [2.008, 0.158, 0.38], 0.032, 0.094, 'x').rotation.z = 1.3
  cylinder(black, [2.055, 0.145, 0.38], 0.027, 0.004, 'x').rotation.z = 1.3
  part(
    'Paliwo i wydech',
    'Zbiornik paliwa',
    golf
      ? 'Przechowuje benzynę pod tylną częścią kabiny. W zbiorniku znajduje się elektryczna pompa paliwa.'
      : 'Przechowuje olej napędowy pod tylną częścią kabiny. Od strony rury wydechowej chroni go osłona cieplna.',
    'fe#page=19',
    [0.09, -0.46, -0.407],
  )
  for (const z of [-0.403, 0.166]) {
    box(steel, [0.808, 0.133, z], [0.526, 0.009, 0.027])
    for (const x of [0.544, 1.072]) {
      box(steel, [x, 0.175, z], [0.013, 0.089, 0.027])
      cylinder(alloy, [x, 0.131, z], 0.009, 0.011, 'y', 6)
    }
  }
  // FE-19/23: leave room on the exhaust side for the tank heat shield.
  box(trim, [0.808, 0.216, -0.174], [0.544, 0.144, 0.882], 0.064)
  box(alloy, [0.808, 0.192, 0.286], [0.525, 0.119, 0.009], 0.004)
  box(alloy, [0.808, 0.132, 0.25], [0.525, 0.009, 0.08], 0.004)
  for (let i = 0; i < 6; i++) box(trim, [0.808, 0.146, -0.477 + 0.118 * i], [0.409, 0.029, 0.038], 0.014)
  box(trim, [0.808, 0.211, -0.174], [0.57, 0.021, 0.891], 0.01)
  for (const x of [0.61, 1.003]) box(trim, [x, 0.145, -0.17], [0.027, 0.023, 0.726], 0.011)
  if (golf) {
    cylinder(alloy, [0.738, 0.281, -0.354], 0.069, 0.014)
    cylinder(black, [0.738, 0.247, -0.354], 0.048, 0.083)
    box(trim, [0.75, 0.294, -0.359], [0.04, 0.021, 0.051], 0.005)
    pipe(black, 0.027, [
      [0.83, 0.21, -0.54], [0.938, 0.3, -0.7],
      [1.128, 0.677, -0.731], [1.397, 0.752, -0.8],
    ])
  } else {
    pipe(black, 0.027, [
      [0.83, 0.21, -0.54],
      [0.916, 0.302, -0.706],
      [1.125, 0.714, -0.738],
      [1.466, 0.785, -0.792],
    ])
  }
  part(
    'Paliwo i wydech',
    'Przewody paliwowe',
    golf
      ? 'Przewód paliwowy doprowadza benzynę ze zbiornika do listwy wtryskowej. Drugi przewód prowadzi pary paliwa do układu ich odzysku.'
      : 'Doprowadzają paliwo ze zbiornika do silnika i prowadzą nadmiar z powrotem.',
    'fe',
    [0.14, -0.348, -0.49],
  )
  for (const z of [-0.254, -0.224])
    pipe(steel, 0.006, [
      [0.752, 0.224, z],
      [0.608, 0.188, z],
      [-0.65, 0.188, z],
      [-0.881, 0.34, z],
      [-0.976, 0.529, z],
      golf ? [-1.454, 0.674, z] : [-1.105, 0.56, z],
    ])
}

function golfTiming(b: Builder) {
  const { part, box, cylinder, ring, pipe, steel, alloy, trim, rubber } = b
  part(
    'Silnik', 'Wałek rozrządu i zawory',
    'Jeden wałek steruje ośmioma zaworami. Zawory dolotowe wpuszczają mieszankę, a wydechowe otwierają drogę spalinom.',
    'em', [0.09, 0.79, 0.33],
  )
  cylinder(steel, [-1.31, 0.731, -0.12], 0.016, 0.533, 'z')
  for (let i = 0; i < 4; i++) {
    const z = -0.3 + i * 0.12
    for (const s of sides) {
      b.oval(alloy, [-1.31 + s * 0.009, 0.734, z + s * 0.017], [0.026, 0.02, 0.013], [0, 0, s * 0.43])
      cylinder(steel, [-1.31 + s * 0.064, 0.681, z], 0.005, 0.08)
      cylinder(alloy, [-1.31 + s * 0.064, 0.641, z], 0.017, 0.006)
      for (let j = 0; j < 5; j++) ring(trim, [-1.31 + s * 0.064, 0.676 + j * 0.006, z], 0.012, 0.002, 'y')
      box(alloy, [-1.31 + s * 0.034, 0.715, z], [0.066, 0.013, 0.024], 0.005, [0, 0, -s * 0.17])
    }
  }
  part(
    'Silnik', 'Pasek rozrządu',
    'Zębaty pasek synchronizuje wał korbowy z wałkiem rozrządu i napędza pompę cieczy chłodzącej.',
    'em', [0.08, 0.42, -0.69],
  )
  const pulleys = [[-1.31, 0.731, 0.068], [-1.385, 0.49, 0.034], [-1.31, 0.367, 0.041], [-1.224, 0.536, 0.035]]
  for (const [x, y, radius] of pulleys) {
    cylinder(steel, [x, y, -0.428], radius, 0.038, 'z')
    ring(alloy, [x, y, -0.451], radius - 0.008, 0.004)
    cylinder(alloy, [x, y, -0.452], 0.014, 0.014, 'z', 6)
  }
  for (const z of [-0.413, -0.426, -0.439]) {
    pipe(rubber, 0.009, [
      [-1.31, 0.801, z], [-1.373, 0.76, z], [-1.402, 0.61, z],
      [-1.417, 0.485, z], [-1.355, 0.379, z], [-1.31, 0.323, z],
      [-1.27, 0.35, z], [-1.194, 0.511, z], [-1.192, 0.55, z],
      [-1.251, 0.75, z], [-1.31, 0.801, z],
    ], 62)
  }
}

function golfCover(b: Builder) {
  const { part, box, cylinder, ring, chrome, black, trim, steel } = b
  part('Silnik', 'Pokrywa zaworów', 'Uszczelnia górę głowicy i mieści wlew oleju.', 'em', [0.02, 0.96, -0.13])
  box(b.casting, [-1.313, 0.752, -0.12], [0.244, 0.057, 0.528], 0.024)
  box(black, [-1.315, 0.779, -0.12], [0.227, 0.033, 0.518], 0.017)
  box(trim, [-1.314, 0.799, -0.092], [0.169, 0.015, 0.336], 0.012)
  for (const s of sides) {
    for (const z of [-0.316, -0.18, -0.032, 0.104])
      cylinder(steel, [-1.313 + s * 0.102, 0.784, z], 0.008, 0.008, 'y', 6)
    box(trim, [-1.315 + s * 0.076, 0.805, -0.075], [0.008, 0.006, 0.287], 0.003)
  }
  b.badge('1.6 MPI', [-1.318, 0.809, -0.08], [0, 0.041, 0.167], true, '#303031', '#c4c6c6', true)
  cylinder(black, [-1.303, 0.805, -0.303], 0.032, 0.026)
  ring(trim, [-1.303, 0.816, -0.303], 0.03, 0.004, 'y')
  box(chrome, [-1.303, 0.82, -0.303], [0.031, 0.004, 0.007], 0.002)
}

function golfInjection(b: Builder) {
  const { part, cylinder, pipe, box, ring, alloy, steel, trim } = b
  part(
    'Paliwo i wydech', 'Listwa MPI i wtryskiwacze',
    'Listwa zasila cztery elektrycznie sterowane wtryskiwacze. Każdy podaje benzynę do kanału dolotowego przed zaworem.',
    'em', [-0.44, 0.47, 0.25],
  )
  cylinder(alloy, [-1.474, 0.718, -0.12], 0.013, 0.445, 'z')
  cylinder(steel, [-1.474, 0.718, -0.344], 0.016, 0.018, 'z', 6)
  for (let i = 0; i < 4; i++) {
    const z = -0.3 + i * 0.12
    cylinder(steel, [-1.474, 0.694, z], 0.011, 0.052)
    ring(trim, [-1.474, 0.671, z], 0.01, 0.003, 'y')
    box(trim, [-1.488, 0.692, z], [0.027, 0.024, 0.024], 0.004)
  }
  pipe(trim, 0.008, [[-1.474, 0.718, 0.105], [-1.447, 0.694, 0.151], [-1.38, 0.663, 0.158]])
}

function golfIntake(b: Builder) {
  const { part, box, pipe, ring, cylinder, trim, black, casting, steel } = b
  part(
    'Silnik', 'Kolektor dolotowy i przepustnica',
    'Przepustnica reguluje dopływ powietrza. Cztery kanały kolektora rozdzielają strumień przed zaworami dolotowymi.',
    'em', [-0.43, 0.53, -0.25],
  )
  box(trim, [-1.558, 0.659, -0.114], [0.13, 0.117, 0.494], 0.032)
  for (let i = 0; i < 4; i++) {
    const z = -0.3 + i * 0.12
    pipe(trim, 0.036, [
      [-1.461, 0.658, z], [-1.511, 0.696, z], [-1.56, 0.76, z],
      [-1.631, 0.741, z], [-1.636, 0.674, z], [-1.589, 0.645, z],
    ], 29)
    ring(black, [-1.481, 0.671, z], 0.036, 0.004, 'x')
  }
  cylinder(casting, [-1.548, 0.701, 0.163], 0.044, 0.093, 'z')
  ring(steel, [-1.548, 0.701, 0.21], 0.039, 0.003)
  cylinder(steel, [-1.548, 0.701, 0.205], 0.032, 0.004, 'z').rotateY(0.39)
  box(black, [-1.502, 0.688, 0.162], [0.046, 0.067, 0.073], 0.01)
  part(
    'Silnik', 'Filtr i przewód powietrza',
    'Wkład filtra zatrzymuje pył. Przewód prowadzi oczyszczone powietrze do przepustnicy.',
    'em', [-0.3, 0.34, 0.68],
  )
  box(black, [-1.338, 0.688, 0.467], [0.259, 0.111, 0.257], 0.026)
  box(trim, [-1.338, 0.748, 0.467], [0.275, 0.027, 0.27], 0.015)
  for (let i = 0; i < 6; i++)
    box(black, [-1.438 + i * 0.039, 0.764, 0.466], [0.014, 0.008, 0.214], 0.004)
  pipe(black, 0.039, [
    [-1.406, 0.693, 0.351], [-1.503, 0.711, 0.333], [-1.552, 0.715, 0.274], [-1.548, 0.701, 0.202],
  ], 28)
  for (const z of [0.224, 0.236, 0.248, 0.26]) ring(trim, [-1.549, 0.708, z], 0.04, 0.004)
  pipe(trim, 0.034, [[-1.472, 0.654, 0.49], [-1.578, 0.543, 0.478], [-1.758, 0.546, 0.472]])
}

function golfExhaustManifold(b: Builder) {
  const { part, box, pipe, cylinder, steel, casting, alloy } = b
  part(
    'Silnik', 'Kolektor wydechowy',
    'Łączy cztery kanały wydechowe głowicy i prowadzi spaliny do katalizatora trójdrożnego.',
    'em', [0.43, 0.1, -0.3],
  )
  box(casting, [-1.155, 0.657, -0.122], [0.03, 0.069, 0.457], 0.011)
  for (let i = 0; i < 4; i++) {
    const z = -0.3 + i * 0.12
    pipe(steel, 0.022, [[-1.151, 0.663, z], [-1.063, 0.625, z], [-1.023, 0.558, z], [-1.065, 0.484, -0.108]], 24)
    for (const dz of [-0.03, 0.03])
      cylinder(alloy, [-1.132, 0.679, z + dz], 0.007, 0.014, 'x', 6)
  }
  part(
    'Silnik', 'Osłona cieplna kolektora',
    'Chroni sąsiednie części przed promieniowaniem gorącego kolektora.',
    'em', [0.41, 0.64, -0.32],
  )
  b.grid(casting, 25, 16, (u, v) => [
    -1.147 + 0.164 * u,
    0.686 - 0.172 * u ** 2 + 0.004 * Math.cos(v * Math.PI * 8) * u,
    -0.315 + 0.393 * v,
  ])
  for (const z of [-0.28, 0.03]) cylinder(steel, [-1.094, 0.667, z], 0.009, 0.012, 'y', 6)
}

function golfExpansionTank(b: Builder) {
  const { part, box, cylinder, oval, ring, pipe, trim, steel } = b
  part(
    'Silnik', 'Zbiornik wyrównawczy',
    'Zbiornik przyjmuje nadmiar płynu chłodzącego. Korek utrzymuje ciśnienie w układzie.',
    'lc', [-0.23, 0.3, -0.69],
  )
  const reservoir = paint('#d7c6ba', 0.53, 0)
  const cap = paint('#174e86', 0.39, 0.06)
  const x = -1.58
  const y = 0.68
  const z = -0.554
  oval(reservoir, [x, y, z], [0.106, 0.081, 0.106])
  ring(reservoir, [x, y, z], 0.104, 0.004, 'y')
  cylinder(reservoir, [x, 0.752, z], 0.033, 0.03)
  cylinder(cap, [x, 0.775, z], 0.035, 0.023)
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6
    cylinder(cap, [x + 0.034 * Math.sin(a), 0.775, z + 0.034 * Math.cos(a)], 0.003, 0.017, 'y', 6)
  }
  box(steel, [x, 0.646, z - 0.071], [0.09, 0.02, 0.07], 0.009)
  pipe(trim, 0.013, [[x - 0.054, 0.636, z], [-1.728, 0.648, -0.489], [-1.801, 0.685, -0.414]])
}

function golfIgnition(b: Builder) {
  const { part, box, cylinder, ring, pipe, alloy, steel, pale, black, trim } = b
  part(
    'Silnik', 'Świece zapłonowe',
    'Iskra między elektrodami zapala sprężoną mieszankę benzyny i powietrza w cylindrze.',
    'em', [-0.31, 0.56, -0.53],
  )
  for (let i = 0; i < 4; i++) {
    const z = -0.3 + i * 0.12
    cylinder(steel, [-1.329, 0.647, z], 0.007, 0.027)
    for (let j = 0; j < 5; j++) ring(alloy, [-1.329, 0.638 + j * 0.004, z], 0.007, 0.0014, 'y')
    cylinder(steel, [-1.329, 0.67, z], 0.011, 0.018, 'y', 6)
    cylinder(pale, [-1.329, 0.693, z], 0.007, 0.032)
    for (let j = 0; j < 4; j++) ring(pale, [-1.329, 0.683 + j * 0.006, z], 0.007, 0.0017, 'y')
    cylinder(alloy, [-1.329, 0.713, z], 0.004, 0.012)
    pipe(steel, 0.0018, [[-1.324, 0.635, z], [-1.324, 0.627, z], [-1.329, 0.627, z]], 4)
  }
  part(
    'Silnik', 'Cewka i przewody zapłonowe',
    'Cewka podnosi napięcie. Przewody doprowadzają impulsy do czterech świec w kolejności zapłonu.',
    'em', [-0.52, 0.64, 0.14],
  )
  box(trim, [-1.423, 0.711, 0.175], [0.083, 0.057, 0.109], 0.013)
  for (let i = 0; i < 4; i++) {
    const z = -0.3 + 0.12 * i
    const x = -1.411 + 0.013 * i
    cylinder(black, [-1.329, 0.722, z], 0.009, 0.023)
    pipe(black, 0.0045, [[-1.329, 0.73, z], [x, 0.755 + 0.007 * i, z + 0.031], [x, 0.753, 0.131 + i * 0.024]])
    cylinder(trim, [x, 0.748, 0.131 + i * 0.024], 0.007, 0.019)
  }
}

function golfCatalyst(b: Builder) {
  const { part, cylinder, ring, pipe, casting, steel, alloy, black } = b
  part(
    'Paliwo i wydech', 'Katalizator trójdrożny i sondy lambda',
    'Katalizator ogranicza emisję tlenków azotu, tlenku węgla i węglowodorów. Sondy mierzą zawartość tlenu przed i za wkładem.',
    'em', [0.36, -0.235, -0.36],
  )
  const x = -1.065
  const z = -0.108
  cylinder(casting, [x, 0.405, z], 0.066, 0.136)
  for (const s of sides) {
    b.grid(alloy, 32, 5, (u, v): Point => {
      const a = u * Math.PI * 2
      const radius = 0.065 - 0.038 * v
      return [x + Math.cos(a) * radius, 0.405 + s * (0.068 + 0.027 * v), z + Math.sin(a) * radius]
    })
    ring(steel, [x, 0.405 + s * 0.059, z], 0.067, 0.004, 'y')
    cylinder(alloy, [x, 0.405 + s * 0.089, z + 0.036], 0.009, 0.039, 'z', 6)
    pipe(black, 0.0032, [[x, 0.405 + s * 0.089, z + 0.053], [-1.01, 0.46, -0.017], [-0.975, 0.552, 0.016]])
  }
}

function hdiTiming(b: Builder) {
  const { part, box, cylinder, oval, ring, pipe, chrome, steel, alloy, rubber } = b
  part(
    'Silnik',
    'Wałek rozrządu',
    'Jeden wałek w głowicy (SOHC) otwiera zawory dolotowe i wydechowe za pośrednictwem dźwigienek.',
    'c3',
    [0.07, 0.68, -0.122],
  )
  cylinder(chrome, [-1.31, 0.712, -0.13], 0.013, 0.548, 'z')
  for (let i = 0; i < 4; i++) {
    for (const s of sides) {
      const z = -0.3 + i * 0.12 + s * 0.022
      const x = -1.31 + s * 0.056
      oval(steel, [-1.31, 0.712, z], [0.017, 0.025, 0.008], [0, 0, i * 1.57 + s * 0.6])
      box(alloy, [-1.31 + s * 0.028, 0.693, z], [0.065, 0.012, 0.014], 0.003, [0, 0, s * 0.09])
      cylinder(chrome, [x, 0.663, z], 0.005, 0.059)
      cylinder(steel, [x, 0.636, z], 0.017, 0.005)
    }
  }
  part(
    'Silnik',
    'Pasek rozrządu',
    'Pasek zębaty synchronizuje wał korbowy z wałkiem rozrządu. Napędza też pompę wysokiego ciśnienia i pompę cieczy chłodzącej.',
    'c3',
    [-0.07, 0.088, -0.59],
  )
  const beltZ = -0.418
  for (const [x, y, radius] of [
    [-1.31, 0.712, 0.06],
    [-1.135, 0.59, 0.048],
    [-1.31, 0.367, 0.041],
    [-1.385, 0.49, 0.027],
  ]) {
    cylinder(steel, [x, y, beltZ], radius, 0.024, 'z')
    ring(alloy, [x, y, beltZ - 0.012], radius - 0.008, 0.003)
    cylinder(chrome, [x, y, beltZ - 0.018], 0.011, 0.01, 'z', 6)
    const teeth = Math.round(radius * 520)
    for (let i = 0; i < teeth; i++) {
      const angle = (i * 2 * Math.PI) / teeth
      box(
        steel,
        [x + radius * Math.cos(angle), y + radius * Math.sin(angle), beltZ],
        [0.005, 0.005, 0.023],
        0,
        [0, 0, angle],
      )
    }
  }
  for (const z of [beltZ - 0.01, beltZ, beltZ + 0.01])
    pipe(rubber, 0.007, [
      [-1.379, 0.711, z],
      [-1.355, 0.763, z],
      [-1.301, 0.781, z],
      [-1.263, 0.759, z],
      [-1.107, 0.636, z],
      [-1.08, 0.59, z],
      [-1.099, 0.55, z],
      [-1.271, 0.336, z],
      [-1.31, 0.317, z],
      [-1.354, 0.342, z],
      [-1.418, 0.485, z],
      [-1.408, 0.521, z],
      [-1.379, 0.711, z],
    ], 88)
}

function hdiCover(b: Builder) {
  const { part, box, cylinder, ring, black, trim, steel, amber } = b
  part(
    'Silnik',
    'Górna osłona 1.4 HDi',
    'Profilowana osłona zakrywa górę zespołu silnika i tłumi część hałasu. Wycięcie daje dostęp do korka wlewu oleju.',
    'c3',
    [0.03, 0.96, -0.13],
  )
  box(black, [-1.31, 0.741, -0.12], [0.264, 0.065, 0.491], 0.019)
  box(trim, [-1.313, 0.784, -0.122], [0.302, 0.066, 0.525], 0.03)
  box(black, [-1.329, 0.812, -0.042], [0.232, 0.015, 0.307], 0.015)
  box(trim, [-1.284, 0.825, -0.031], [0.091, 0.023, 0.247], 0.01)
  for (const x of [-1.426, -1.402, -1.377, -1.352])
    box(trim, [x, 0.825, -0.042], [0.013, 0.014, 0.254], 0.006)
  b.badge('1.4 HDi', [-1.284, 0.838, -0.031], [0, 0.062, 0.197], true, '#242627', '#ededeb', true)
  cylinder(black, [-1.303, 0.819, -0.293], 0.04, 0.01)
  cylinder(trim, [-1.303, 0.833, -0.293], 0.03, 0.024)
  ring(steel, [-1.303, 0.838, -0.293], 0.029, 0.002, 'y')
  box(amber, [-1.303, 0.847, -0.293], [0.012, 0.006, 0.039], 0.003)
  for (const z of [-0.348, 0.092])
    cylinder(steel, [-1.418, 0.813, z], 0.009, 0.01, 'y', 6)
}

function hdiInjection(b: Builder) {
  const { part, cylinder, box, pipe, black, trim, steel, alloy, gold } = b
  part(
    'Silnik',
    'Pompa wysokiego ciśnienia',
    'Pompa tłoczy olej napędowy do wspólnej listwy pod wysokim ciśnieniem. Dawki paliwa odmierzają sterowane elektrycznie wtryskiwacze.',
    'c3',
    [0.27, 0.18, -0.35],
  )
  cylinder(steel, [-1.135, 0.59, -0.342], 0.042, 0.112, 'z')
  box(alloy, [-1.135, 0.606, -0.341], [0.074, 0.081, 0.083], 0.014)
  cylinder(gold, [-1.115, 0.653, -0.342], 0.01, 0.023, 'y', 6)
  pipe(alloy, 0.005, [[-1.115, 0.657, -0.342], [-1.082, 0.657, -0.353], [-1.073, 0.63, -0.33]])

  part(
    'Silnik',
    'Listwa common rail',
    'Gromadzi paliwo pod wysokim ciśnieniem i zasila cztery wtryskiwacze osobnymi stalowymi przewodami.',
    'c3',
    [0.42, 0.36, 0.06],
  )
  cylinder(steel, [-1.073, 0.63, -0.113], 0.017, 0.434, 'z')
  cylinder(black, [-1.073, 0.63, 0.112], 0.016, 0.026, 'z', 6)
  for (let i = 0; i < 4; i++) {
    const z = -0.3 + i * 0.12
    cylinder(alloy, [-1.073, 0.646, z], 0.011, 0.018, 'y', 6)
  }

  part(
    'Silnik',
    'Wtryskiwacze i przewody',
    'Sterownik otwiera wtryskiwacze, które rozpylają olej napędowy bezpośrednio w cylindrach. Paliwo zapala się w gorącym, sprężonym powietrzu.',
    'c3',
    [0.32, 0.56, 0.11],
  )
  for (let i = 0; i < 4; i++) {
    const z = -0.3 + i * 0.12
    cylinder(steel, [-1.235, 0.718, z], 0.012, 0.104)
    box(trim, [-1.22, 0.751, z - 0.01], [0.032, 0.024, 0.023], 0.004)
    pipe(alloy, 0.004, [
      [-1.235, 0.768, z],
      [-1.208, 0.775, z + 0.012],
      [-1.155, 0.724, z + 0.014],
      [-1.073, 0.655, z],
    ])
  }
}

function nissanTiming(b: Builder) {
  const { part, cylinder, oval, ring, pipe, chrome, steel, gold, alloy, trim } = b
  for (const s of sides) {
    const intake = s > 0
    const x = -1.31 + s * 0.057
    part(
      'Silnik',
      intake ? 'Wałek rozrządu · dolot' : 'Wałek rozrządu · wydech',
      intake
        ? 'Krzywki otwierają zawory dolotowe, przez które do cylindrów trafia powietrze.'
        : 'Krzywki otwierają zawory wydechowe, umożliwiając usunięcie spalin z cylindrów.',
      'em#page=118',
      [s * 0.219, 0.68, -0.122],
    )
    cylinder(chrome, [x, 0.712, -0.13], 0.013, 0.548, 'z')
    for (let i = 0; i < 4; i++)
      for (const dz of [-0.022, 0.022]) {
        const z = -0.3 + 0.12 * i + dz
        oval(steel, [x, 0.712, z], [0.017, 0.026, 0.008], [0, 0, i * 1.57])
        cylinder(chrome, [x, 0.67, z], 0.005, 0.074)
        cylinder(steel, [x, 0.63, z], 0.016, 0.005)
        ring(gold, [x, 0.687, z], 0.011, 0.003, 'y')
      }
  }
  part(
    'Silnik',
    'Łańcuchy rozrządu',
    'Dwa łańcuchy synchronizują wał korbowy z pompą wtryskową i wałkami rozrządu. Przebieg pokazano w uproszczeniu.',
    'em#page=98',
    [-0.07, 0.088, -0.59],
  )
  for (const [x, y, r] of [
    [-1.367, 0.712, 0.047],
    [-1.253, 0.712, 0.047],
    [-1.11, 0.561, 0.069],
    [-1.31, 0.367, 0.043],
  ]) {
    cylinder(steel, [x, y, -0.402], r, 0.021, 'z')
    ring(alloy, [x, y, -0.414], r - 0.006, 0.005)
    cylinder(gold, [x, y, -0.42], 0.015, 0.02, 'z', 6)
    for (let j = 0; j < 12; j++) {
      const a = (j * Math.PI) / 6
      cylinder(trim, [x + r * 0.65 * Math.cos(a), y + r * 0.65 * Math.sin(a), -0.415], 0.006, 0.009, 'z')
    }
  }
  pipe(
    trim,
    0.008,
    [
      [-1.413, 0.712, -0.414],
      [-1.382, 0.757, -0.414],
      [-1.247, 0.758, -0.414],
      [-1.057, 0.608, -0.414],
      [-1.058, 0.518, -0.414],
      [-1.143, 0.503, -0.414],
      [-1.394, 0.67, -0.414],
      [-1.413, 0.712, -0.414],
    ],
    50,
  )
  pipe(
    steel,
    0.009,
    [
      [-1.346, 0.388, -0.395],
      [-1.337, 0.334, -0.395],
      [-1.274, 0.339, -0.395],
      [-1.05, 0.516, -0.395],
      [-1.066, 0.612, -0.395],
      [-1.157, 0.622, -0.395],
      [-1.346, 0.388, -0.395],
    ],
    50,
  )
}

function nissanCover(b: Builder) {
  const { part, box, cylinder, ring, black, trim, steel } = b
  part(
    'Silnik',
    'Pokrywa zaworów',
    'Uszczelnia górę głowicy i ogranicza rozprysk oleju.',
    'em',
    [0.03, 0.96, -0.13],
  )
  box(trim, [-1.31, 0.748, -0.118], [0.307, 0.081, 0.543], 0.036)
  box(black, [-1.31, 0.785, -0.118], [0.226, 0.016, 0.474], 0.008)
  box(trim, [-1.31, 0.791, -0.118], [0.217, 0.009, 0.465], 0.004)
  for (let i = 0; i < 10; i++) {
    const x = -1.401 + 0.02 * i
    box(trim, [x, 0.798, -0.118], [0.008, 0.008, 0.444], 0.004)
  }
  cylinder(trim, [-1.298, 0.804, -0.287], 0.038, 0.019)
  box(trim, [-1.309, 0.805, -0.094], [0.069, 0.015, 0.218], 0.007)
  for (const s of sides) {
    for (const x of [-1.203, -1.31, -1.414]) {
      cylinder(black, [x, 0.787, -0.118 + s * 0.246], 0.015, 0.009)
      cylinder(steel, [x, 0.793, -0.118 + s * 0.246], 0.008, 0.008, 'y', 6)
    }
    box(trim, [-1.31 + s * 0.127, 0.787, -0.118], [0.012, 0.014, 0.436])
  }
  ring(trim, [-1.298, 0.821, -0.287], 0.032, 0.003, 'y')
  for (let i = 0; i < 14; i++) {
    const a = (2 * Math.PI * i) / 14
    cylinder(trim, [-1.298 + 0.032 * Math.sin(a), 0.815, -0.287 + 0.032 * Math.cos(a)], 0.003, 0.014, 'y', 6)
  }
  cylinder(black, [-1.298, 0.812, -0.287], 0.032, 0.021)
  box(black, [-1.309, 0.813, -0.094], [0.06, 0.009, 0.208])
  b.badge('NISSAN', [-1.309, 0.819, -0.094], [0, 0.044, 0.18], true, '#191a1b', '#e2e2e1', true)
  box(steel, [-1.298, 0.825, -0.287], [0.011, 0.004, 0.046])
}

function nissanInjection(b: Builder) {
  const { part, cylinder, pipe, box, gold, alloy, steel, trim } = b
  part(
    'Silnik',
    'Wtryskiwacze i przewody',
    'Rozpylają paliwo w komorach spalania. Gorące, sprężone powietrze powoduje samozapłon.',
    'em',
    [0.32, 0.56, 0.11],
  )
  for (let i = 0; i < 4; i++) {
    const z = -0.3 + i * 0.12
    cylinder(gold, [-1.224, 0.718, z], 0.015, 0.117)
    pipe(alloy, 0.006, [
      [-1.224, 0.77, z],
      [-1.17, 0.791, z],
      [-1.092, 0.682, z],
      [-1.108, 0.571, -0.15 + 0.022 * i],
    ])
  }
  part(
    'Paliwo i wydech',
    'Pompa wtryskowa',
    'Wytwarza ciśnienie i rozdziela dawki paliwa do wtryskiwaczy poszczególnych cylindrów.',
    'ec#page=500',
    [0.153, 0.23, -0.33],
  )
  cylinder(steel, [-1.105, 0.561, -0.247], 0.062, 0.288, 'z')
  box(trim, [-1.105, 0.618, -0.229], [0.13, 0.052, 0.186])
  for (let i = 0; i < 4; i++) cylinder(gold, [-1.111, 0.561, -0.152 + 0.021 * i], 0.013, 0.047, 'x')
}
