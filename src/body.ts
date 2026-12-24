import { front, rear, mix, profile, sides, paint, type Builder, type Point } from './model.ts'

const belt = (x: number) =>
  profile(x, [
    [-1.85, 0.745],
    [-1.65, 0.795],
    [-1.32, 0.838],
    [-0.91, 0.877],
    [-0.74, 0.889],
    [0.25, 0.931],
    [1.45, 0.967],
    [1.91, 0.95],
  ])
const width = (x: number) =>
  profile(x, [
    [-1.85, 0.748],
    [-1.68, 0.802],
    [-1.38, 0.839],
    [-0.75, 0.851],
    [0.7, 0.853],
    [1.48, 0.844],
    [1.77, 0.82],
    [1.91, 0.774],
  ])
const sideZ = (x: number, y: number) =>
  width(x) - 0.052 * ((y - 0.59) / 0.38) ** 2 - 0.013 * Math.max(0, (y - belt(x) + 0.145) / 0.145) ** 2
const bottom = (x: number) => {
  const d = Math.min(Math.abs(x - front), Math.abs(x - rear))
  return d < 0.358 ? 0.311 + Math.sqrt(0.358 ** 2 - d ** 2) : 0.195
}
const topZ = (x: number) => sideZ(x, belt(x))
const roofY = (x: number) =>
  profile(x, [
    [-0.155, 1.376],
    [0.04, 1.404],
    [0.31, 1.424],
    [0.69, 1.431],
    [1.01, 1.428],
    [1.32, 1.415],
    [1.57, 1.39],
  ])
const roofZ = (x: number) =>
  profile(x, [
    [-0.155, 0.59],
    [0.11, 0.63],
    [0.5, 0.65],
    [1.16, 0.65],
    [1.57, 0.607],
  ])
const hoodHeight = (x: number) => belt(x) + 0.041
const nose = (z: number) => -2.082 + 0.232 * (Math.abs(z) / 0.748) ** 3.48
const tail = (z: number) => 2.077 - 0.167 * (Math.abs(z) / 0.774) ** 3.6
const frontZ = (x: number) => 0.67 + 0.025 * (x + 1.85)
const doorTop = (x: number) =>
  profile(x, [
    [-0.799, 0.89],
    [-0.57, 1.07],
    [-0.33, 1.243],
    [-0.17, 1.331],
    [0, 1.376],
    [0.27, 1.402],
    [0.86, 1.413],
    [1.2, 1.4],
    [1.395, 1.36],
    [1.56, 1.26],
  ])
const sideWindowZ = (x: number, y: number) =>
  mix(topZ(x), roofZ(x), Math.min(1, (y - belt(x)) / (roofY(x) - belt(x)))) +
  0.022 * Math.sin((Math.PI * (y - belt(x))) / (roofY(x) - belt(x)))

export function bodywork(b: Builder) {
  const {
    part,
    box,
    oval,
    pipe,
    grid,
    ring,
    badge,
    body,
    trim,
    black,
    chrome,
    glass,
    red,
    lens,
    amber,
    pale,
    alloy,
  } = b
  const sidePart = (name: string, description: string, shift: Point) =>
    part('Nadwozie', name, description, 'bt', shift)
  const lampRed = paint('#dd0a1a', 0.19, 0.44)
  const smoked = paint('#66737d', 0.13, 0.69)
  const clear = paint('#cbdce8', 0.09, 0.35)
  clear.transparent = true
  clear.opacity = 0.32
  clear.depthWrite = false
  function sideSkin(s: number, a: number, c: number) {
    const cuts = [
      a,
      c,
      ...[front, rear].flatMap((x) => [x - 0.358, x + 0.358]).filter((x) => x > a && x < c),
    ].sort((x, y) => x - y)
    for (let i = 1; i < cuts.length; i++) {
      const left = cuts[i - 1],
        right = cuts[i]
      const hasArch = bottom((left + right) / 2) > 0.2
      grid(body, Math.ceil((right - left) * 80), 14, (u, v) => {
        const x = mix(left, right, u)
        const y = mix(hasArch ? bottom(x) : 0.195, belt(x), v)
        return [x, y, s * sideZ(x, y)]
      })
    }
  }
  for (const s of sides) {
    const side = s > 0 ? 'lewy' : 'prawy'
    sidePart('Błotnik przedni ' + side, 'Osłania koło i ogranicza rozprysk wody spod opony.', [
      -0.25,
      0.29,
      0.58 * s,
    ])
    sideSkin(s, -1.85, -0.793)
    grid(body, 40, 9, (u, v) => {
      const x = mix(-1.85, -0.793, u)
      const z = mix(topZ(x), frontZ(x), v)
      return [
        x + v * (nose(frontZ(x)) + 1.85) * (1 - u),
        belt(x) + 0.041 * Math.sin(v * 1.57) - 0.021 * (1 - u) ** 7 * v,
        s * z,
      ]
    })
    pipe(trim, 0.004, [
      [-1.835, 0.567, s * 0.757],
      [-1.684, 0.544, s * 0.805],
      [-1.498, 0.539, s * 0.829],
    ])
    oval(amber, [-0.922, 0.754, 0.854 * s], [0.043, 0.021, 0.012])
    sidePart('Błotnik tylny ' + side, 'Łączy bok nadwozia ze słupkiem tylnym i otacza wnękę koła.', [
      0.35,
      0.17,
      0.59 * s,
    ])
    sideSkin(s, 1.285, 1.91)
    grid(body, 22, 12, (u, v) => {
      const x = mix(1.285, mix(1.91, 1.57, v), u)
      const y = mix(belt(x), roofY(x), v)
      return [x, y, s * sideWindowZ(x, y)]
    })
    for (const axle of [front, rear]) {
      sidePart(
        'Nadkole ' + (axle === front ? 'przednie ' : 'tylne ') + (s > 0 ? 'lewe' : 'prawe'),
        'Odgradza koło od komory i chroni wnętrze nadwozia przed błotem.',
        [axle * 0.1, -0.12, s * 0.31],
      )
      grid(black, 52, 4, (u, v) => [
        axle + 0.355 * Math.cos(u * Math.PI),
        0.31 + 0.355 * Math.sin(u * Math.PI),
        s * mix(0.47, 0.814, v),
      ])
      grid(body, 64, 7, (u, v) => {
        const radius = mix(0.343, 0.382, v),
          x = axle + radius * Math.cos(u * Math.PI),
          y = 0.31 + radius * Math.sin(u * Math.PI)
        return [x, y, s * (sideZ(x, y) + 0.003 + 0.015 * Math.sin(v * Math.PI))]
      })
      for (const sign of sides) {
        const x = axle + 0.351 * sign
        grid(body, 4, 6, (u, v) => {
          const y = mix(0.195, 0.31, v)
          return [x + sign * 0.026 * u, y, s * (sideZ(x, y) + 0.012 * Math.sin(u * Math.PI))]
        })
      }
    }
    for (const first of [true, false]) {
      const a = first ? -0.79 : 0.266,
        c = first ? 0.26 : 1.282
      const label = (first ? 'przednie ' : 'tylne ') + (s > 0 ? 'lewe' : 'prawe')
      part(
        'Nadwozie',
        'Drzwi ' + label,
        'Zapewniają dostęp do kabiny. Obracają się wokół zawiasów przy przedniej krawędzi.',
        'bt',
        [first ? -0.19 : 0.28, 0.03, s * 0.965],
        [a, 0.61, 0.834 * s],
        { joint: 'Drzwi', axis: 'y', angle: -s * 1.08 },
      )
      sideSkin(s, a, c)
      const start = (v: number) => (first ? mix(a, -0.135, v) : mix(a, 0.324, v))
      const end = (v: number) => (first ? mix(c, 0.318, v) : mix(c, 1.285, v))
      const windowPoint = (u: number, v: number, offset = 0): Point => {
        const x = mix(start(v), end(v), u),
          y = mix(belt(x), doorTop(mix(start(1), end(1), u)), v)
        return [x, y, s * (sideWindowZ(x, y) + offset)]
      }
      const lo = first ? 0.04 : 0.025,
        hi = first ? 0.963 : 0.947
      grid(body, 4, 12, (u, v) => windowPoint(u * lo, v))
      grid(body, 4, 12, (u, v) => windowPoint(mix(hi, 1, u), v))
      grid(body, 26, 3, (u, v) => windowPoint(mix(lo, hi, u), v * 0.042))
      grid(body, 26, 3, (u, v) => windowPoint(mix(lo, hi, u), 0.94 + 0.06 * v))
      // Mouldings and glass sit in an open frame.
      const pane = (u: number, v: number): Point => windowPoint(mix(lo, hi, u), mix(0.042, 0.94, v), 0.003)
      grid(glass, 26, 10, pane)
      const edges = [
        (t: number) => pane(t, 0),
        (t: number) => pane(t, 1),
        (t: number) => pane(0, t),
        (t: number) => pane(1, t),
      ]
      for (const edge of edges)
        pipe(
          trim,
          0.014,
          Array.from({ length: 14 }, (_, i) => edge(i / 13)),
        )
      if (!first) pipe(trim, 0.011, [pane(0.755, 0), pane(0.735, 0.5), pane(0.71, 1)])
      const post = first ? 0.979 : 0.014
      pipe(trim, 0.023, [windowPoint(post, 0), windowPoint(post, 0.5), windowPoint(post, 0.966)])
      const endStrip = first ? c : 0.953
      box(trim, [(a + endStrip) / 2, 0.431, 0.846 * s], [endStrip - a - 0.036, 0.063, 0.023], 0.011)
      const handle = c - 0.145
      oval(black, [handle, belt(handle) - 0.123, 0.844 * s], [0.089, 0.041, 0.013])
      box(trim, [handle, belt(handle) - 0.113, 0.857 * s], [0.146, 0.035, 0.038], 0.017)
      box(black, [handle, belt(handle) - 0.132, 0.871 * s], [0.097, 0.009, 0.006])
      if (first) oval(chrome, [handle - 0.067, belt(handle) - 0.114, 0.873 * s], [0.01, 0.01, 0.004])
      const seam: Point[] = []
      for (let j = 0; j <= 18; j++) {
        const y = mix(bottom(a), belt(a), j / 18)
        seam.push([a, y, s * (sideZ(a, y) + 0.001)])
      }
      pipe(black, 0.0036, seam)
      box(
        trim,
        [(a + Math.min(c, 0.98)) / 2, 0.57, 0.785 * s],
        [Math.min(c, 0.98) - a - 0.04, 0.51, 0.061],
        0.03,
      )
      box(b.fabric, [(a + Math.min(c, 0.98)) / 2, 0.59, 0.742 * s], [0.44, 0.05, 0.083], 0.021)
      if (first) {
        pipe(trim, 0.035, [
          [-0.648, 0.918, s * 0.755],
          [-0.625, 0.935, s * 0.92],
        ])
        oval(trim, [-0.677, 0.942, s * 0.794], [0.068, 0.055, 0.038])
        oval(body, [-0.636, 0.974, s * 0.974], [0.083, 0.07, 0.131], [0, 0.24 * s, 0])
        oval(black, [-0.595, 0.97, s * 0.974], [0.055, 0.066, 0.123], [0, 0.24 * s, 0])
        oval(chrome, [-0.58, 0.973, s * 0.974], [0.051, 0.055, 0.113], [0, 0.24 * s, 0])
      }
    }
    sidePart('Próg ' + side, 'Usztywnia dolną krawędź otworów drzwiowych.', [0, -0.31, s * 0.54])
    box(body, [0.05, 0.185, s * 0.782], [1.813, 0.067, 0.102], 0.027)
    pipe(trim, 0.005, [
      [-0.8, 0.22, s * 0.816],
      [0, 0.22, s * 0.816],
      [0.93, 0.22, s * 0.816],
    ])
  }
  sidePart(
    'Dach i słupki',
    'Dach zamyka kabinę, a słupki przenoszą obciążenia na dolną część nadwozia.',
    [0.12, 0.91, 0],
  )
  grid(body, 35, 28, (u, v) => {
    const x = mix(-0.155, 1.57, u),
      t = v * 2 - 1
    return [x, roofY(x) + 0.021 * (1 - t * t), roofZ(x) * t]
  })
  for (const s of sides) {
    grid(body, 35, 4, (u, v) => {
      const x = mix(-0.155, 1.29, u),
        y = mix(doorTop(x), roofY(x), v)
      return [x, y, s * sideWindowZ(x, y)]
    })
    grid(body, 24, 8, (u, v) => {
      const x = mix(-0.799, -0.135, u)
      const y = mix(belt(-0.79), doorTop(-0.135), u)
      return [x - 0.035 * v, y + 0.019 * v, s * mix(sideWindowZ(x, y), mix(0.769, 0.59, u), v)]
    })
    pipe(body, 0.033, [
      [-0.788, 0.894, s * 0.772],
      [-0.54, 1.093, s * 0.708],
      [-0.302, 1.274, s * 0.634],
      [-0.13, 1.369, s * 0.588],
    ])
    pipe(trim, 0.008, [
      [-0.13, 1.39, s * 0.552],
      [0.42, 1.436, s * 0.594],
      [1.14, 1.428, s * 0.594],
      [1.54, 1.397, s * 0.563],
    ])
    box(trim, [0.29, 1.12, s * 0.708], [0.07, 0.513, 0.048], 0.018, [-s * 0.356, 0, -0.124])
  }
  pipe(black, 0.006, [
    [0.064, 1.443, 0],
    [0.28, 1.568, 0],
  ])
  oval(black, [0.064, 1.443, 0], [0.055, 0.018, 0.023])
  sidePart('Szyba przednia', 'Osłania kabinę i zapewnia kierowcy widoczność.', [-0.57, 0.49, 0])
  grid(trim, 30, 4, (u, v) => {
    const t = u * 2 - 1
    return [
      mix(-0.795 - 0.069 * (1 - t * t), -0.695, v),
      mix(0.907 + 0.021 * (1 - t * t), 0.845, v),
      t * 0.762,
    ]
  })
  const wind = (u: number, v: number): Point => {
    const t = 2 * u - 1
    return [
      mix(-0.795, -0.155, v) - 0.069 * (1 - t * t) * (1 - v),
      mix(0.907, 1.376, v) + 0.021 * (1 - t * t),
      t * mix(0.769, 0.59, v),
    ]
  }
  grid(glass, 34, 12, wind)
  for (const s of [0, 1]) {
    pipe(
      trim,
      0.014,
      Array.from({ length: 19 }, (_, i) => wind(i / 18, s)),
    )
    pipe(
      trim,
      0.009,
      Array.from({ length: 11 }, (_, i) => wind(s, i / 10)),
    )
    pipe(black, 0.008, [
      wind(0.07 + s * 0.445, 0.052),
      wind(0.27 + s * 0.445, 0.048),
      wind(0.47 + s * 0.445, 0.075),
    ])
  }
  part(
    'Nadwozie',
    'Maska',
    'Osłania komorę silnika. Zawiasy przy podszybiu umożliwiają jej uniesienie.',
    'bt',
    [-0.49, 0.78, 0],
    [-0.805, 0.92, 0],
    { joint: 'Maska', axis: 'z', angle: -1.06 },
  )
  const hood = (u: number, v: number): Point => {
    const t = v * 2 - 1,
      x = mix(-1.85, -0.797, u)
    const z = frontZ(x) * t
    const crease = 0.009 * Math.exp(-((Math.abs(t) - 0.78) ** 2) / 0.003) * Math.sin(u * Math.PI)
    return [
      x + (nose(z) + 1.85) * (1 - u) - 0.072 * (1 - t * t) * u,
      hoodHeight(x) + (0.036 + 0.013 * Math.sin(u * Math.PI)) * (1 - t * t) - 0.021 * (1 - u) ** 7 + crease,
      z,
    ]
  }
  grid(body, 38, 74, hood)
  grid(body, 52, 3, (u, v) => {
    const [x, y, z] = hood(0, u)
    return [x - 0.003, y - v * 0.033, z]
  })
  pipe(
    trim,
    0.003,
    Array.from({ length: 42 }, (_, i) => hood(0, i / 41)),
  )
  grid(trim, 22, 18, (u, v) => {
    const [x, y, z] = hood(0.105 + u * 0.785, 0.101 + v * 0.798)
    return [x, y - 0.012, z]
  })
  for (const s of sides) {
    pipe(
      trim,
      0.0035,
      Array.from({ length: 20 }, (_, i) => {
        const u = i / 19,
          x = mix(-1.85, -0.797, u)
        return [x + (nose(frontZ(x)) + 1.85) * (1 - u), hoodHeight(x) - 0.021 * (1 - u) ** 7, s * frontZ(x)]
      }),
    )
  }
  part(
    'Nadwozie',
    'Klapa bagażnika',
    'Otwiera dostęp do przestrzeni bagażowej wraz z tylną szybą.',
    'bt',
    [0.98, 0.44, 0],
    [1.57, 1.39, 0],
    { joint: 'Bagażnik', axis: 'z', angle: 1.57 },
  )
  const hatch = (u: number, v: number): Point => {
    const t = u * 2 - 1,
      z = t * mix(0.773, 0.607, v)
    return [mix(tail(0.774 * t), 1.57, v), mix(0.95, 1.39, v) + 0.021 * (1 - t * t), z]
  }
  grid(glass, 30, 10, hatch)
  for (const end of [0, 1]) {
    pipe(
      body,
      0.033,
      Array.from({ length: 20 }, (_, i) => hatch(end, i / 19)),
    )
    pipe(
      trim,
      0.017,
      Array.from({ length: 25 }, (_, i) => hatch(i / 24, end)),
    )
  }
  pipe(trim, 0.009, [hatch(0.52, 0.06), hatch(0.42, 0.12), hatch(0.18, 0.15)])
  grid(body, 32, 12, (u, v) => {
    const z = (u * 2 - 1) * 0.774
    return [tail(z), mix(0.473, 0.95 + 0.021 * (1 - (2 * u - 1) ** 2), v), z]
  })
  box(trim, [2.084, 0.685, 0], [0.032, 0.176, 0.588], 0.014)
  badge('ALMERA', [2.103, 0.685, 0], [0, 0.125, 0.51], false, '#f3f4f3', '#17191d')
  box(body, [2.093, 0.793, 0], [0.061, 0.05, 0.536], 0.023)
  pipe(trim, 0.004, [
    [2.078, 0.481, -0.397],
    [2.081, 0.466, 0],
    [2.078, 0.481, 0.397],
  ])
  badge('Almera', [2.078, 0.81, -0.354], [0, 0.032, 0.126], false, '#91222a', '#dedede')
  for (const face of [-1, 1]) {
    const isFront = face < 0
    sidePart(
      isFront ? 'Zderzak przedni i atrapa' : 'Zderzak tylny',
      'Osłania zakończenie nadwozia i pochłania część energii drobnych uderzeń.',
      [face * 0.79, -0.08, 0],
    )
    const shape = isFront ? nose : tail
    const cap = isFront ? 0.756 : 0.479
    const bumper = (u: number, v: number): Point => {
      const t = 2 * u - 1,
        y = mix(0.195, cap, v)
      const z = sideZ(isFront ? -1.85 : 1.91, y) * t
      const shoulder =
        0.032 * Math.sin(Math.PI * v) +
        0.012 * Math.exp(-((v - 0.52) ** 2) / 0.005) +
        0.016 * Math.exp(-((v - 0.066) ** 2) / 0.002)
      return [shape((isFront ? 0.748 : 0.774) * t) + face * shoulder * (1 - t ** 8), y, z]
    }
    grid(body, 64, 24, bumper)
    grid(body, 56, 4, (u, v) => {
      const [x, y, z] = bumper(u, 0)
      return [mix(x, isFront ? -1.85 : 1.91, v), y - 0.009 * Math.sin(v * Math.PI), z]
    })
    const x = face * (isFront ? 2.104 : 2.087)
    if (isFront) {
      grid(black, 34, 8, (u, v) => {
        const z = (u * 2 - 1) * (0.399 + v * 0.055)
        return [nose(z) - 0.037, mix(0.254, 0.383, v), z]
      })
      for (const s of [-1, 0, 1]) box(trim, [nose(0.218 * s) - 0.04, 0.321, 0.218 * s], [0.012, 0.133, 0.016])
      grid(body, 28, 2, (u, v) => [nose(u * 0.865 - 0.4325) - 0.044, 0.311 + 0.011 * v, u * 0.865 - 0.4325])
      box(black, [-2.12, 0.48, 0], [0.037, 0.149, 0.545])
      badge('ALMERA', [-2.141, 0.48, 0], [0, 0.118, 0.504], true, '#f5f6f7', '#15191c')
    }
    ring(chrome, [x, isFront ? 0.765 : 0.877, 0], 0.05, 0.009, 'x')
    badge(
      'NISSAN',
      [x + face * 0.012, isFront ? 0.765 : 0.877, 0],
      [0, 0.035, 0.138],
      isFront,
      '#53575b',
      '#ffffff',
    )
    for (const s of sides) {
      const wrap = (u: number, v: number, offset: number): Point => {
        const z = s * u
        return [shape(z) + face * offset, v, z]
      }
      const moulding = (u: number, v: number, depth: number): Point => {
        const z = mix(0.47 + 0.028 * (2 * v - 1) ** 2, isFront ? 0.745 : 0.758, u)
        const y = mix(isFront ? 0.43 : 0.354, isFront ? 0.505 : 0.429, v)
        const edge = isFront ? -1.85 : 1.91
        const [x] = bumper(0.5 + (0.5 * z) / sideZ(edge, y), (y - 0.195) / (cap - 0.195))
        return [x + face * depth * (0.015 + 0.009 * Math.sin(v * Math.PI)), y, s * (z + 0.006 * depth)]
      }
      grid(trim, 25, 6, (u, v) => moulding(u, v, 1))
      for (const end of [0, 1]) {
        grid(trim, 25, 1, (u, v) => moulding(u, end, v))
        grid(trim, 6, 1, (u, v) => moulding(end, u, v))
      }
      if (isFront) {
        grid(black, 18, 8, (u, v) =>
          wrap(mix(0.06 + 0.039 * (1 - v), 0.28 + 0.03 * v, u), 0.585 + 0.127 * v + 0.014 * u, 0.031),
        )
        for (let i = 0; i < 4; i++)
          grid(i === 2 ? chrome : trim, 12, 1, (u, v) =>
            wrap(
              mix(0.098 - i * 0.008, 0.281 + 0.008 * i, u),
              0.594 + i * 0.031 + 0.013 * u + v * 0.009,
              0.034,
            ),
          )
        for (const [index, mat] of [trim, smoked, lens].entries()) {
          grid(mat, 16, 6, (u, v) => {
            const z = 0.566 + (u - 0.5) * (0.153 - index * 0.014) * (1 - 0.13 * (2 * v - 1) ** 4)
            const y = 0.319 + (v - 0.5) * (0.093 - index * 0.013)
            const [x] = bumper(0.5 + (0.5 * z) / sideZ(-1.85, y), (y - 0.195) / (cap - 0.195))
            return [x - 0.002 - index * 0.002, y, s * z]
          })
        }
      }
    }
    sidePart(
      isFront ? 'Reflektory przednie' : 'Lampy tylne',
      isFront
        ? 'Oświetlają drogę. Zewnętrzne sekcje sygnalizują skręt.'
        : 'Sygnalizują obecność, skręcanie i hamowanie samochodu.',
      [face * 0.74, 0.36, 0],
    )
    for (const s of sides) {
      const light = (u: number, v: number, offset: number): Point => {
        const z = isFront
          ? mix(0.343 + 0.038 * (1 - v), 0.749 - 0.035 * (2 * v - 1) ** 2, u)
          : mix(0.484 + 0.087 * v, 0.779 - 0.054 * (2 * v - 1) ** 2, u)
        const y = isFront
          ? 0.588 + 0.013 * u + v * (0.146 + 0.017 * u - 0.035 * u ** 6)
          : 0.518 + 0.05 * u + v * (0.318 + 0.048 * u)
        return [shape(z) + face * (offset + 0.008 * Math.sin(v * Math.PI)), y, z * s]
      }
      grid(isFront ? smoked : red, 30, 9, (u, v) => light(u, v, 0.029))
      for (const end of [0, 1]) {
        grid(trim, 28, 2, (u, v) => light(u, end, mix(-0.019, 0.032, v)))
        grid(trim, 12, 2, (u, v) => light(end, u, mix(-0.019, 0.032, v)))
        pipe(
          trim,
          0.006,
          Array.from({ length: 16 }, (_, i) => light(i / 15, end, 0.034)),
        )
        pipe(
          trim,
          0.006,
          Array.from({ length: 12 }, (_, i) => light(end, i / 11, 0.034)),
        )
      }
      if (isFront) {
        for (const center of [0.202, 0.53]) {
          grid(chrome, 36, 9, (u, v) => {
            const a = u * Math.PI * 2
            return light(
              center + v * 0.155 * Math.cos(a),
              0.489 + v * 0.432 * Math.sin(a),
              0.031 + 0.009 * v * v,
            )
          })
          for (let j = 0; j < 20; j++) {
            const a = (j * Math.PI) / 10
            const point = (v: number) =>
              light(center + v * 0.147 * Math.cos(a), 0.49 + v * 0.418 * Math.sin(a), 0.033 + 0.009 * v * v)
            pipe(j % 2 ? alloy : smoked, 0.0019, [point(0.33), point(0.74), point(1)], 3)
          }
          oval(pale, light(center, 0.489, 0.039), [0.008, 0.017, 0.021])
        }
        grid(lens, 9, 6, (u, v) => light(0.712 + 0.28 * u, v, 0.033))
        for (let i = 1; i <= 8; i++)
          pipe(chrome, 0.002, [
            light(0.73 + i * 0.028, 0.05, 0.039),
            light(0.73 + i * 0.028, 0.5, 0.039),
            light(0.73 + i * 0.028, 0.96, 0.039),
          ])
        oval(amber, light(0.847, 0.44, 0.041), [0.012, 0.025, 0.023])
        grid(clear, 30, 9, (u, v) => light(u, v, 0.052))
      } else {
        grid(lens, 24, 4, (u, v) => light(0.058 + 0.88 * u, 0.55 + 0.135 * v, 0.037))
        for (let i = 1; i < 18; i++)
          grid(i > 10 && i < 14 ? chrome : lampRed, 20, 1, (u, v) =>
            light(0.06 + 0.88 * u, 0.051 * i + 0.022 * v, 0.039),
          )
        grid(clear, 30, 9, (u, v) => light(u, v, 0.045))
      }
    }
  }
}
