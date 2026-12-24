import { sides, type Builder } from './model.ts'

export function cabin(b: Builder) {
  const {
    part,
    box,
    oval,
    cylinder,
    ring,
    pipe,
    body,
    alloy,
    chrome,
    trim,
    black,
    steel,
    fabric,
    red,
    pale,
  } = b
  part(
    'Nadwozie',
    'Podłoga i przegroda',
    'Stanowi podstawę kabiny. Przegroda oddziela pasażerów od komory silnika.',
    'bt',
    [0, -0.8, 0],
  )
  box(steel, [0.144, 0.246, 0], [1.84, 0.077, 1.56], 0.03)
  box(black, [0.144, 0.294, 0], [1.84, 0.023, 1.52])
  box(black, [-0.764, 0.557, 0], [0.046, 0.672, 1.58])
  box(fabric, [1.45, 0.392, 0], [1.05, 0.106, 1.28])
  box(black, [1.518, 0.314, 0], [0.83, 0.064, 1.37], 0.032)
  cylinder(steel, [1.68, 0.255, -0.12], 0.285, 0.117, 'y', 48)
  ring(trim, [1.68, 0.197, -0.12], 0.262, 0.013, 'y')
  for (let i = 0; i < 5; i++) box(trim, [1.68, 0.196, -0.29 + 0.082 * i], [0.317, 0.012, 0.02])
  box(black, [-1.4, 0.223, 0], [0.96, 0.032, 1.21])
  box(body, [-1.855, 0.707, 0], [0.123, 0.042, 1.369], 0.018)
  box(trim, [-1.77, 0.732, 0], [0.044, 0.032, 1.371])
  box(black, [-1.952, 0.455, 0], [0.032, 0.476, 0.909])
  box(steel, [-1.856, 0.735, 0], [0.073, 0.022, 0.159])
  box(black, [-1.855, 0.748, 0], [0.045, 0.009, 0.102])
  for (let i = 0; i < 9; i++) {
    const z = -0.6 + i * 0.15
    cylinder(steel, [-1.854, 0.735, z], 0.011, 0.012, 'y', 6)
  }
  for (let i = 0; i < 6; i++) box(steel, [-0.09, 0.205, -0.646 + i * 0.107], [1.238, 0.022, 0.046])
  for (const s of sides) {
    box(steel, [-0.22, 0.211, s * 0.495], [0.114, 0.042, 0.562])
    box(trim, [-1.74, 0.493, s * 0.561], [0.277, 0.372, 0.176], 0.038)
    box(body, [-1.261, 0.539, s * 0.696], [0.897, 0.283, 0.119], 0.051)
    cylinder(body, [-1.203, 0.741, s * 0.612], 0.123, 0.078)
    ring(black, [-1.203, 0.783, s * 0.612], 0.073, 0.008, 'y')
    cylinder(trim, [-1.203, 0.787, s * 0.612], 0.052, 0.024)
    cylinder(steel, [-1.203, 0.803, s * 0.612], 0.019, 0.008, 'y', 6)
    for (let i = 0; i < 3; i++) {
      const a = i * 2.094
      cylinder(
        alloy,
        [-1.203 + 0.091 * Math.sin(a), 0.789, s * 0.612 + 0.091 * Math.cos(a)],
        0.011,
        0.017,
        'y',
        6,
      )
    }
    box(body, [0.114, 0.193, s * 0.438], [2.43, 0.058, 0.081])
    for (const x of [-1.213, 1.322]) box(trim, [x, 0.525, s * 0.502], [0.624, 0.361, 0.057], 0.025)
    box(black, [1.609, 0.651, s * 0.708], [0.62, 0.451, 0.091], 0.042)
    box(trim, [-0.806, 0.563, s * 0.762], [0.098, 0.617, 0.062])
  }
  part(
    'Wnętrze',
    'Deska rozdzielcza',
    'Mieści zestaw wskaźników, nawiewy i elementy sterowania. Przyjęto kierownicę po lewej.',
    'bt#page=26',
    [-0.25, 0.56, 0],
  )
  box(trim, [-0.568, 0.748, 0], [0.412, 0.249, 1.526], 0.093)
  oval(black, [-0.479, 0.859, 0.378], [0.162, 0.094, 0.24])
  for (const s of sides) {
    cylinder(black, [-0.349, 0.833, 0.383 + s * 0.086], 0.076, 0.023, 'x')
    ring(alloy, [-0.336, 0.833, 0.383 + s * 0.086], 0.068, 0.003, 'x')
    box(red, [-0.331, 0.842, 0.383 + s * 0.086], [0.004, 0.061, 0.005], 0, [-s * 0.78, 0, 0])
    for (let i = 0; i < 11; i++) {
      const a = i * 0.4189 - 2.095
      box(
        pale,
        [-0.331, 0.833 + 0.057 * Math.cos(a), 0.383 + s * 0.086 + 0.057 * Math.sin(a)],
        [0.003, 0.009, 0.003],
        0,
        [a, 0, 0],
      )
    }
    for (const z of [0.68, 0.073]) {
      box(black, [-0.361, 0.775, s * z], [0.037, 0.077, 0.111])
      for (let j = 0; j < 4; j++) box(steel, [-0.341, 0.749 + j * 0.016, s * z], [0.004, 0.004, 0.094], 0)
    }
  }
  box(black, [-0.36, 0.63, 0], [0.074, 0.211, 0.277], 0.03)
  box(steel, [-0.321, 0.674, 0], [0.009, 0.062, 0.197])
  box(black, [-0.314, 0.674, 0], [0.009, 0.043, 0.125])
  box(b.gold, [-0.308, 0.675, 0], [0.003, 0.022, 0.073])
  for (const s of sides) {
    cylinder(black, [-0.31, 0.676, s * 0.083], 0.014, 0.016, 'x')
    box(black, [-0.353, 0.823, s * 0.075], [0.029, 0.026, 0.13])
  }
  box(red, [-0.336, 0.823, 0], [0.016, 0.028, 0.044])
  box(black, [-0.427, 0.587, -0.407], [0.102, 0.162, 0.491], 0.028)
  box(trim, [-0.371, 0.587, -0.407], [0.018, 0.15, 0.473])
  box(black, [-0.359, 0.635, -0.407], [0.024, 0.027, 0.087])
  box(trim, [-0.32, 1.298, 0], [0.038, 0.108, 0.028])
  box(black, [-0.304, 1.238, 0], [0.043, 0.082, 0.251], 0.016)
  box(steel, [-0.28, 1.238, 0], [0.009, 0.069, 0.235], 0.004)
  for (let i = -1; i <= 1; i++) cylinder(trim, [-0.317, 0.599, i * 0.075], 0.029, 0.026, 'x')
  part(
    'Wnętrze',
    'Kierownica i kolumna',
    'Przekazują obrót kierownicy do przekładni kierowniczej.',
    'bt',
    [-0.09, 0.8, 0.482],
  )
  ring(black, [-0.188, 0.753, 0.387], 0.166, 0.018, 'x').rotation.z = 0.34
  pipe(steel, 0.029, [
    [-0.516, 0.547, 0.387],
    [-0.188, 0.753, 0.387],
  ])
  box(trim, [-0.188, 0.753, 0.387], [0.069, 0.121, 0.148], 0.034, [0, 0, 0.32])
  box(trim, [-0.188, 0.753, 0.387], [0.032, 0.048, 0.314])
  box(trim, [-0.169, 0.661, 0.387], [0.027, 0.158, 0.046], 0.01, [0, 0, 0.31])
  ring(chrome, [-0.147, 0.762, 0.387], 0.029, 0.004, 'x')
  b.badge('NISSAN', [-0.14, 0.763, 0.387], [0, 0.021, 0.082], false, '#8e949b', '#202328')
  for (const s of sides)
    pipe(black, 0.009, [
      [-0.299, 0.689, 0.389],
      [-0.29, 0.715, 0.387 + 0.144 * s],
      [-0.265, 0.721, 0.387 + 0.194 * s],
    ])
  part(
    'Wnętrze',
    'Pedały',
    'Od lewej kierowca obsługuje sprzęgło, hamulec i przyspieszenie.',
    'cl#page=8',
    [-0.27, -0.33, 0.77],
  )
  for (let i = 0; i < 3; i++) {
    const z = 0.507 - 0.116 * i
    pipe(steel, 0.009, [
      [-0.656, 0.608, z],
      [-0.632, 0.491, z],
      [-0.559, 0.392, z],
    ])
    box(
      black,
      [-0.554, 0.397, z],
      [0.021, i === 2 ? 0.106 : 0.06, i === 2 ? 0.043 : 0.079],
      0.009,
      [0, 0, 0.375],
    )
    for (let j = 0; j < 3; j++) box(trim, [-0.54 - j * 0.005, 0.384 + j * 0.014, z], [0.005, 0.004, 0.046])
  }
  part(
    'Wnętrze',
    'Konsola i dźwignia biegów',
    'Dźwignia umożliwia wybór przełożenia skrzyni. Obok znajduje się hamulec postojowy.',
    'bt',
    [0.134, 0.413, 0.083],
  )
  box(trim, [0.046, 0.367, 0], [0.891, 0.145, 0.215], 0.048)
  cylinder(black, [-0.096, 0.463, 0], 0.065, 0.065)
  cylinder(steel, [-0.096, 0.514, 0], 0.011, 0.124)
  oval(trim, [-0.096, 0.582, 0], [0.036, 0.042, 0.034])
  box(black, [0.15, 0.473, 0.048], [0.244, 0.034, 0.037], 0.014, [0, 0, -0.21])
  for (const s of sides) {
    part(
      'Wnętrze',
      s > 0 ? 'Fotel kierowcy' : 'Fotel pasażera',
      'Podpiera ciało w czasie jazdy. Zagłówek ogranicza ruch głowy do tyłu.',
      'bt',
      [0.01, 0.44, s * 0.633],
    )
    const z = s * 0.393
    box(trim, [0.065, 0.357, z], [0.47, 0.085, 0.418])
    box(fabric, [0.029, 0.471, z], [0.518, 0.152, 0.467], 0.066)
    box(fabric, [0.29, 0.764, z], [0.144, 0.627, 0.461], 0.066, [0, 0, -0.175])
    for (const sign of sides) {
      box(trim, [0.28, 0.762, z + 0.19 * sign], [0.172, 0.575, 0.094], 0.046, [0, 0, -0.175])
      box(trim, [0.019, 0.499, z + 0.19 * sign], [0.496, 0.136, 0.096], 0.046)
      cylinder(chrome, [0.345, 1.086, z + 0.077 * sign], 0.009, 0.144)
    }
    for (let j = 0; j < 6; j++)
      box(trim, [0.198 + 0.013 * j, 0.648 + j * 0.06, z], [0.009, 0.006, 0.272], 0.002)
    box(fabric, [0.349, 1.176, z], [0.14, 0.167, 0.296], 0.056, [0, 0, -0.101])
  }
  part(
    'Wnętrze',
    'Tylna kanapa',
    'Zapewnia miejsca dla pasażerów z tyłu i oddziela ich od przestrzeni bagażowej.',
    'bt',
    [0.617, 0.76, 0],
  )
  box(fabric, [0.873, 0.502, 0], [0.514, 0.212, 1.353], 0.095)
  box(fabric, [1.133, 0.784, 0], [0.172, 0.592, 1.31], 0.064, [0, 0, -0.253])
  for (const s of sides) box(trim, [1.216, 1.102, s * 0.404], [0.157, 0.159, 0.287], 0.056)
  part(
    'Wnętrze',
    'Półka bagażnika',
    'Osłania przewożone przedmioty za oparciem kanapy.',
    'bt',
    [0.739, 0.593, 0],
  )
  box(fabric, [1.583, 0.903, 0], [0.71, 0.033, 1.267], 0.015)
}
