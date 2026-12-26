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
    [-1.812, 0.769],
    [-1.764, 0.786],
    [-1.68, 0.802],
    [-1.38, 0.839],
    [-0.75, 0.851],
    [0.7, 0.853],
    [1.48, 0.844],
    [1.77, 0.82],
    [1.828, 0.808],
    [1.876, 0.792],
    [1.91, 0.774],
  ])
const sideZ = (x: number, y: number) =>
  width(x) +
  0.005 * Math.exp(-(((y - belt(x) + 0.106) / 0.075) ** 2)) -
  0.052 * ((y - 0.59) / 0.38) ** 2 -
  0.013 * Math.max(0, (y - belt(x) + 0.145) / 0.145) ** 2
const bottom = (x: number) => {
  const d = Math.min(Math.abs(x - front), Math.abs(x - rear))
  return d < 0.358 ? 0.311 + Math.sqrt(0.358 ** 2 - d ** 2) : 0.195
}
const topZ = (x: number) => sideZ(x, belt(x))
const roofY = (x: number) =>
  profile(x, [
    [-0.155, 1.376],
    [0.04, 1.409],
    [0.31, 1.424],
    [0.69, 1.431],
    [1.01, 1.428],
    [1.32, 1.415],
    [1.5, 1.397],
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
    [1.2, 1.371],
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
    steel,
  } = b
  const sidePart = (name: string, description: string, shift: Point) =>
    part('Nadwozie', name, description, 'bt', shift)
  const lampRed = paint('#dd0a1a', 0.19, 0.44)
  const smoked = paint('#b6b9bc', 0.21, 0.68)
  const clear = paint('#eceae6', 0.08, 0.31)
  clear.transparent = true
  clear.opacity = 0.15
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
      grid(body, Math.ceil((right - left) * 86), 38, (u, v) => {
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
    pipe(
      trim,
      0.0019,
      Array.from({ length: 17 }, (_, i) => {
        const x = -1.855 + (0.352 * i) / 16,
          y = 0.559 - (0.02 * i) / 16
        return [x, y, s * (sideZ(x, y) + 0.001)]
      }),
    )
    oval(trim, [-0.961, 0.743, 0.848 * s], [0.047, 0.025, 0.011])
    oval(amber, [-0.961, 0.743, 0.849 * s], [0.043, 0.021, 0.012])
    sidePart('Błotnik tylny ' + side, 'Łączy bok nadwozia ze słupkiem tylnym i otacza wnękę koła.', [
      0.35,
      0.17,
      0.59 * s,
    ])
    sideSkin(s, 1.285, 1.91)
    pipe(
      trim,
      0.003,
      Array.from({ length: 15 }, (_, i) => {
        const x = mix(1.634, 1.91, i / 14),
          y = 0.494
        return [x, y, s * (sideZ(x, y) + 0.002)]
      }),
    )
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
        const radius = mix(0.343, 0.39, v),
          x = axle + radius * Math.cos(u * Math.PI),
          y = 0.31 + radius * Math.sin(u * Math.PI)
        return [x, y, s * (sideZ(x, y) + 0.003 + 0.008 * Math.sin(v * Math.PI))]
      })
      grid(trim, 62, 3, (u, v) => {
        const x = axle + 0.344 * Math.cos(u * Math.PI)
        const y = 0.31 + 0.344 * Math.sin(u * Math.PI)
        return [x, y, s * mix(0.796, sideZ(x, y) + 0.003, v)]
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
        const inset = first ? 0.08 * v ** 5 : 0.058 * (1 - v) ** 6 + 0.209 * v ** 4
        const x = mix(start(v) + (first ? inset : 0), end(v) - (first ? 0 : inset * u ** 3), u),
          y = mix(belt(x), doorTop(mix(start(1), end(1), u)), v)
        return [x, y, s * (sideWindowZ(x, y) + offset)]
      }
      const lo = first ? 0.04 : 0.025,
        hi = first ? 0.963 : 0.947
      grid(body, 4, 18, (u, v) => {
        const [x, y, z] = windowPoint(lo, v)
        const edge = start(v)
        const rimY = mix(belt(edge), doorTop(start(1)), v)
        return [mix(edge, x, u), mix(rimY, y, u), mix(s * sideWindowZ(edge, rimY), z, u)]
      })
      grid(body, 6, 24, (u, v) => {
        const [x, y, z] = windowPoint(hi, v)
        const edge = end(v)
        const rimY = mix(belt(edge), doorTop(end(1)), v)
        return [mix(x, edge, u), mix(y, rimY, u), mix(z, s * sideWindowZ(edge, rimY), u)]
      })
      grid(body, 26, 3, (u, v) => windowPoint(mix(lo, hi, u), v * 0.042))
      grid(body, 26, 3, (u, v) => {
        const [x, y, z] = windowPoint(mix(lo, hi, u), 0.94)
        const edge = mix(start(1), end(1), mix(lo, hi, u))
        const rimY = doorTop(edge)
        return [mix(x, edge, v), mix(y, rimY, v), mix(z, s * sideWindowZ(edge, rimY), v)]
      })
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
      if (!first) {
        pipe(trim, 0.013, [pane(0.78, 0), pane(0.757, 0.5), pane(0.75, 1)])
        pipe(
          trim,
          0.0026,
          Array.from({ length: 24 }, (_, i) => windowPoint(1, i / 23, 0.002)).map(([, y], i) => {
            const x = end(i / 23)
            return [x, y, s * (sideWindowZ(x, y) + 0.002)] as Point
          }),
        )
        pipe(
          trim,
          0.0028,
          Array.from({ length: 16 }, (_, i) => {
            const y = mix(bottom(c), belt(c), i / 15)
            return [c, y, s * (sideZ(c, y) + 0.001)]
          }),
        )
      }
      const post = first ? 0.979 : 0.014
      pipe(trim, 0.019, [windowPoint(post, 0.04), windowPoint(post, 0.5), windowPoint(post, 0.966)])
      const endStrip = first ? c : 0.932
      grid(trim, 34, 10, (u, v) => {
        const x = mix(
          a + (first ? 0.107 + 0.036 * (v * 2 - 1) ** 3 + 0.019 * (v * 2 - 1) ** 4 : 0.004),
          endStrip - (first ? 0.004 : 0.017 + 0.022 * (v * 2 - 1) ** 4),
          u,
        )
        const y = 0.402 + v * 0.083 + 0.008 * (x + 0.72)
        return [x, y, s * (sideZ(x, y) + 0.003 + 0.013 * Math.sin(v * Math.PI) ** 0.5)]
      })
      const handle = first ? c - 0.17 : c - 0.213
      const h = belt(handle) - 0.137
      const z = sideZ(handle, h)
      box(trim, [handle, h, s * (z + 0.004)], [0.163, 0.065, 0.022], 0.011)
      oval(black, [handle, h - 0.006, s * (z + 0.015)], [0.069, 0.026, 0.008])
      box(trim, [handle + 0.006, h + 0.012, s * (z + 0.022)], [0.126, 0.026, 0.018], 0.009)
      if (first) oval(chrome, [handle - 0.06, h - 0.012, s * (z + 0.021)], [0.008, 0.008, 0.003])
      const seam: Point[] = []
      for (let j = 0; j <= 18; j++) {
        const y = mix(bottom(a), belt(a), j / 18)
        seam.push([a, y, s * (sideZ(a, y) + 0.001)])
      }
      pipe(black, 0.0021, seam)
      box(
        trim,
        [(a + Math.min(c, 0.98)) / 2, 0.57, 0.785 * s],
        [Math.min(c, 0.98) - a - 0.04, 0.51, 0.061],
        0.03,
      )
      box(b.fabric, [(a + Math.min(c, 0.98)) / 2, 0.59, 0.742 * s], [0.44, 0.05, 0.083], 0.021)
      if (first) {
        box(trim, [-0.184, 0.826, s * 0.766], [0.819, 0.082, 0.048], 0.023)
        box(b.fabric, [-0.112, 0.705, s * 0.755], [0.64, 0.155, 0.026], 0.012)
        box(black, [-0.229, 0.737, s * 0.734], [0.124, 0.065, 0.028], 0.014)
        box(b.steel, [-0.228, 0.741, s * 0.715], [0.089, 0.015, 0.015], 0.007)
        box(trim, [-0.135, 0.603, s * 0.715], [0.413, 0.065, 0.088], 0.025)
        box(black, [-0.207, 0.636, s * 0.711], [0.166, 0.016, 0.068])
        for (let i = 0; i < 3; i++) {
          const x = -0.257 + i * 0.048
          box(trim, [x, 0.65, s * 0.711], [0.038, 0.017, 0.045], 0.005)
          box(b.pale, [x - 0.007, 0.659, s * 0.711], [0.002, 0.001, 0.014], 0)
        }
        b.cylinder(black, [-0.355, 0.471, s * 0.751], 0.088, 0.026, 'z')
        b.ring(trim, [-0.355, 0.471, s * 0.732], 0.078, 0.006)
        pipe(trim, 0.035, [
          [-0.648, 0.918, s * 0.755],
          [-0.625, 0.935, s * 0.92],
        ])
        grid(trim, 8, 6, (u, v) => windowPoint(u * 0.165 * (1 - v), v * 0.56, 0.012))
        oval(trim, [-0.677, 0.942, s * 0.794], [0.068, 0.055, 0.038])
        box(black, [-0.626, 0.946, s * 0.964], [0.12, 0.074, 0.24], 0.036, [0, 0.24 * s, 0])
        oval(body, [-0.629, 0.983, s * 0.968], [0.087, 0.069, 0.127], [0, 0.24 * s, -0.07])
        oval(black, [-0.595, 0.97, s * 0.974], [0.045, 0.061, 0.111], [0, 0.24 * s, 0])
        oval(chrome, [-0.58, 0.973, s * 0.974], [0.039, 0.052, 0.104], [0, 0.24 * s, 0])
      }
    }
    sidePart('Próg ' + side, 'Usztywnia dolną krawędź otworów drzwiowych.', [0, -0.31, s * 0.54])
    box(body, [0.05, 0.185, s * 0.774], [1.813, 0.06, 0.089], 0.027)
    pipe(trim, 0.003, [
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
    return [
      x,
      roofY(x) + mix(0.009, 0.021, u) * (1 - t * t) + 0.027 * Math.sin(u * Math.PI) * (1 - t ** 8),
      roofZ(x) * t,
    ]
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
      [-0.13, 1.356, s * 0.588],
    ])
    pipe(
      trim,
      0.0025,
      Array.from({ length: 32 }, (_, i) => {
        const x = mix(-0.127, 1.55, i / 31)
        return [x, roofY(x) + 0.002 + 0.0105 * Math.sin((i / 31) * Math.PI), s * (roofZ(x) - 0.038)]
      }),
    )
    box(trim, [0.29, 1.131, s * 0.694], [0.064, 0.488, 0.043], 0.018, [-s * 0.356, 0, -0.124])
  }
  pipe(black, 0.006, [
    [0.064, 1.455, 0],
    [0.349, 1.649, 0],
  ])
  oval(black, [0.064, 1.438, 0], [0.055, 0.024, 0.027])
  pipe(trim, 0.011, [
    [0.064, 1.455, 0],
    [0.107, 1.485, 0],
  ])
  oval(black, [0.349, 1.649, 0], [0.0075, 0.0075, 0.0075])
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
      mix(-0.795, -0.155, v) - 0.069 * (1 - t * t) * (1 - v) - 0.023 * (1 - t ** 4) * Math.sin(Math.PI * v),
      mix(0.907, 1.376, v) + mix(0.021, 0.009, v) * (1 - t * t),
      t * mix(0.769, 0.59, v),
    ]
  }
  grid(glass, 42, 18, wind)
  // Inner ceramic border and rubber gasket follow the compound glass contour.
  for (const edge of [0, 1]) {
    grid(trim, 32, 4, (u, v) => {
      const t = 2 * u - 1
      return wind(u, edge ? 1 - v * (0.034 + 0.041 * t ** 10) : v * (0.064 + 0.047 * t ** 10))
    })
    grid(trim, 18, 2, (u, v) => wind(edge ? 1 - 0.022 * v : 0.022 * v, u))
  }
  for (const s of [0, 1]) {
    pipe(
      trim,
      0.009,
      Array.from({ length: 19 }, (_, i) => wind(i / 18, s)),
    )
    pipe(
      trim,
      0.016,
      Array.from({ length: 11 }, (_, i) => wind(s, i / 10)),
    )
    const pivot = wind(0.39 + s * 0.44, 0.025)
    pivot[1] += 0.012
    oval(trim, pivot, [0.021, 0.012, 0.018])
    const joint = wind(0.265 + s * 0.445, 0.055)
    joint[1] += 0.014
    pipe(trim, 0.008, [pivot, joint])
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
    const crease = 0.0045 * Math.exp(-((Math.abs(t) - 0.78) ** 2) / 0.004) * Math.sin(u * Math.PI)
    return [
      x + (nose(z) + 1.85) * (1 - u) - 0.072 * (1 - t * t) * u,
      hoodHeight(x) + (0.036 + 0.021 * Math.sin(u * Math.PI)) * (1 - t * t) - 0.021 * (1 - u) ** 7 + crease,
      z,
    ]
  }
  grid(body, 38, 74, hood)
  ring(trim, [-2.101, 0.783, 0], 0.043, 0.009, 'x')
  ring(chrome, [-2.105, 0.783, 0], 0.043, 0.006, 'x')
  badge('NISSAN', [-2.113, 0.783, 0], [0, 0.029, 0.116], true, '#727374', '#ffffff')
  grid(body, 52, 3, (u, v) => {
    const [x, y, z] = hood(0, u)
    return [x - 0.016 * Math.sin(v * 1.57), y - v * (0.049 + 0.023 * Math.exp(-((z / 0.16) ** 2))), z]
  })
  pipe(
    trim,
    0.003,
    Array.from({ length: 42 }, (_, i) => {
      const [x, y, z] = hood(0, i / 41)
      return [x - 0.017, y - 0.049 - 0.023 * Math.exp(-((z / 0.16) ** 2)), z]
    }),
  )
  grid(trim, 22, 18, (u, v) => {
    const [x, y, z] = hood(0.105 + u * 0.785, 0.101 + v * 0.798)
    return [x, y - 0.012, z]
  })
  for (const s of sides) {
    pipe(
      trim,
      0.0019,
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
  const rearWindow = (u: number, v: number): Point => {
    const lip = 0.042 + 0.061 * (2 * v - 1) ** 8
    return hatch(mix(lip, 1 - lip, u), mix(0.069, 0.913, v))
  }
  grid(glass, 32, 18, rearWindow)
  for (const end of [0, 1]) {
    for (const vertical of [false, true]) {
      const along = (t: number): Point => (vertical ? rearWindow(end, t) : rearWindow(t, end))
      grid(body, 32, 6, (t, v) => {
        const inner = along(t),
          outer = vertical ? hatch(end, t) : hatch(t, end)
        return [mix(inner[0], outer[0], v), mix(inner[1], outer[1], v), mix(inner[2], outer[2], v)]
      })
      pipe(
        trim,
        0.013,
        Array.from({ length: 32 }, (_, i) => along(i / 31)),
      )
    }
  }
  for (const end of [0, 1]) {
    pipe(
      body,
      0.018,
      Array.from({ length: 20 }, (_, i) => hatch(end, i / 19)),
    )
    pipe(
      trim,
      0.005,
      Array.from({ length: 25 }, (_, i) => hatch(i / 24, end)),
    )
  }
  pipe(trim, 0.009, [hatch(0.52, 0.04), hatch(0.42, 0.135), hatch(0.19, 0.178)])
  oval(black, hatch(0.52, 0.04), [0.023, 0.022, 0.022])
  box(lampRed, [1.637, 1.368, 0], [0.019, 0.025, 0.253])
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
  badge('Almera', [2.078, 0.81, -0.354], [0, 0.032, 0.126], false, '#dedddb', '#515257')
  ring(chrome, [2.084, 0.877, 0], 0.048, 0.008, 'x')
  badge('NISSAN', [2.095, 0.877, 0], [0, 0.031, 0.123], false, '#727374', '#ffffff')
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
        0.019 * Math.exp(-((v - 0.066) ** 2) / 0.002)
      // Curl the corners into the fenders without moving the seam or the lamp seats.
      const contour = t - (isFront ? 0.32 : 0.21) * t ** 15 * (1 - t * t) * (1 - v ** 4)
      return [
        shape((isFront ? 0.748 : 0.774) * contour) + face * (shoulder - 0.049 * (1 - v) ** 8) * (1 - t ** 8),
        y,
        z,
      ]
    }
    grid(body, 78, 42, bumper)
    grid(body, 56, 4, (u, v) => {
      const [x, y, z] = bumper(u, 0)
      return [mix(x, isFront ? -1.85 : 1.91, v), y - 0.009 * Math.sin(v * Math.PI), z]
    })

    if (isFront) {
      const lowerGrille = (u: number, v: number): Point => {
        const z = (u * 2 - 1) * (0.451 + v * 0.027 - 0.036 * (2 * v - 1) ** 6)
        return [nose(z) - 0.037, mix(0.251, 0.386, v), z]
      }
      grid(black, 40, 16, lowerGrille)
      for (const edge of [0, 1]) {
        pipe(
          alloy,
          0.005,
          Array.from({ length: 40 }, (_, i) => lowerGrille(i / 39, edge)),
        )
        pipe(
          alloy,
          0.005,
          Array.from({ length: 18 }, (_, i) => lowerGrille(edge, i / 17)),
        )
      }
      for (const y of [0.275, 0.354]) {
        grid(trim, 36, 3, (u, v) => {
          const z = (u - 0.5) * 0.91
          return [nose(z) - 0.038 - 0.005 * v, y + v * 0.008, z]
        })
      }
      for (const s of [-1, 0, 1]) box(trim, [nose(0.218 * s) - 0.04, 0.321, 0.218 * s], [0.012, 0.133, 0.016])
      grid(steel, 28, 2, (u, v) => [nose(u * 0.92 - 0.46) - 0.044, 0.311 + 0.011 * v, u * 0.92 - 0.46])
      box(black, [-2.12, 0.48, 0], [0.029, 0.149, 0.558])
      badge('ALMERA', [-2.136, 0.48, 0], [0, 0.134, 0.536], true, '#f5f6f7', '#15191c')
    }
    for (const s of sides) {
      const wrap = (u: number, v: number, offset: number): Point => {
        const z = s * u
        return [shape(z) + face * offset, v, z]
      }
      const moulding = (u: number, v: number, depth: number): Point => {
        const z = mix(
          0.464 + 0.022 * (2 * v - 1) ** 4,
          sideZ(isFront ? -1.85 : 1.91, mix(isFront ? 0.43 : 0.354, isFront ? 0.505 : 0.429, v)),
          u,
        )
        const y = mix(isFront ? 0.43 : 0.354, isFront ? 0.505 : 0.429, v)
        const edge = isFront ? -1.85 : 1.91
        const [x] = bumper(0.5 + (0.5 * z) / sideZ(edge, y), (y - 0.195) / (cap - 0.195))
        return [x + face * depth * (0.015 + 0.009 * Math.sin(v * Math.PI)), y, s * (z + 0.006 * depth)]
      }
      grid(trim, 25, 6, (u, v) => moulding(u, v, 1))
      grid(trim, 24, 8, (u, v) => {
        const x = mix(
          isFront ? -1.868 : 1.927,
          (isFront ? -1.645 : 1.677) + face * (0.02 * (v * 2 - 1) ** 4),
          u,
        )
        const y = mix(isFront ? 0.43 : 0.354, isFront ? 0.505 : 0.429, v) + 0.006 * u
        return [x, y, s * (sideZ(x, y) + 0.006 + 0.011 * Math.sin(v * Math.PI) * u)]
      })
      for (const end of [0, 1]) {
        grid(trim, 25, 1, (u, v) => moulding(u, end, v))
        grid(trim, 6, 1, (u, v) => moulding(end, u, v))
      }
      if (isFront) {
        const intake = (u: number, v: number) =>
          wrap(
            mix(
              0.067 + 0.012 * v + 0.011 * (2 * v - 1) ** 4,
              0.261 + 0.065 * v - 0.012 * (2 * v - 1) ** 4,
              u,
            ),
            0.571 + 0.137 * v + 0.016 * u + 0.009 * Math.sin(u * Math.PI) * v,
            0.031,
          )
        grid(black, 20, 12, intake)
        for (const edge of [0, 1]) {
          pipe(
            chrome,
            0.008,
            Array.from({ length: 20 }, (_, i) => intake(i / 19, edge)),
          )
          pipe(
            chrome,
            0.008,
            Array.from({ length: 16 }, (_, i) => intake(edge, i / 15)),
          )
        }
        for (let i = 0; i < 4; i++)
          grid(i === 2 ? chrome : trim, 12, 1, (u, v) =>
            wrap(
              mix(0.075 + i * 0.004, 0.257 + 0.016 * i, u),
              0.594 + i * 0.031 + 0.012 * u + v * (i === 2 ? 0.013 : 0.006),
              0.037,
            ),
          )
        for (const [index, mat] of [trim, smoked, chrome].entries()) {
          grid(mat, 16, 6, (u, v) => {
            const z = 0.566 + (u - 0.5) * (0.153 - index * 0.014) * (1 - 0.13 * (2 * v - 1) ** 4)
            const y = 0.319 + (v - 0.5) * (0.093 - index * 0.013)
            const [x] = bumper(0.5 + (0.5 * z) / sideZ(-1.85, y), (y - 0.195) / (cap - 0.195))
            return [
              x -
                0.003 -
                index * 0.004 -
                index * 0.006 * Math.sin(u * Math.PI) * Math.sin(v * Math.PI) +
                (index === 2 ? 0.0007 * Math.cos(u * 35) : 0),
              y,
              s * z,
            ]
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
        const round = Math.sin(v * Math.PI) ** 0.62
        const z = isFront
          ? mix(0.314 + 0.043 * v + 0.013 * (2 * v - 1) ** 6, 0.745 + 0.041 * round, u)
          : mix(0.47 + 0.11 * v ** 2, 0.714 + 0.097 * round, u)
        const y = isFront
          ? 0.568 + 0.011 * u + 0.025 * u ** 6 + v * (0.146 + 0.062 * u - 0.073 * u ** 7)
          : 0.527 + 0.036 * u ** 5 + v * (0.274 + 0.122 * Math.sin(u * 1.78))
        // Blend continuously onto the side rather than joining two separate lenses.
        const reach = (isFront ? 0.069 : 0.103) * u ** 11 * round
        const x = shape(z) + face * (offset + 0.008 * round - reach)
        return [x, y, s * (z + u ** 8 * (offset - 0.028))]
      }
      grid(isFront ? smoked : red, 30, 9, (u, v) => light(u, v, 0.029))
      for (const end of [0, 1]) {
        grid(trim, 28, 2, (u, v) => light(u, end, mix(-0.019, 0.032, v)))
        grid(trim, 20, 2, (u, v) => light(end, u, mix(end ? 0.017 : -0.019, 0.032, v)))
        pipe(
          trim,
          0.0045,
          Array.from({ length: 16 }, (_, i) => light(i / 15, end, 0.034)),
        )
        pipe(
          trim,
          0.006,
          Array.from({ length: 12 }, (_, i) => light(end, i / 11, 0.034)),
        )
      }
      if (isFront) {
        for (const center of [0.195, 0.526]) {
          for (const [radius, mat] of [
            [1, trim],
            [0.91, chrome],
            [0.77, steel],
            [0.34, alloy],
            [0.22, steel],
          ] as const) {
            const rim = Array.from({ length: 41 }, (_, i) => {
              const angle = (i * Math.PI) / 20
              return light(
                center + radius * 0.16 * Math.cos(angle),
                0.49 + radius * 0.44 * Math.sin(angle),
                0.034 + radius ** 2 * 0.012,
              )
            })
            pipe(mat, radius > 0.85 ? 0.0041 : 0.0024, rim, 42)
          }
          grid(chrome, 64, 12, (u, v) => {
            const a = u * Math.PI * 2
            return light(
              center + v * 0.155 * Math.cos(a),
              0.489 + v * 0.432 * Math.sin(a),
              0.031 + 0.013 * v * v + 0.0032 * Math.cos(a * 8) * v + 0.005 * Math.sin(v * 8),
            )
          })
          for (let j = 0; j < 12; j++) {
            const a = (j * Math.PI) / 6
            const point = (v: number) =>
              light(center + v * 0.147 * Math.cos(a), 0.49 + v * 0.418 * Math.sin(a), 0.033 + 0.009 * v * v)
            pipe(j % 3 ? alloy : smoked, 0.0007, [point(0.33), point(0.74), point(1)], 3)
          }
          oval(steel, light(center, 0.489, 0.038), [0.006, 0.016, 0.019])
          oval(chrome, light(center, 0.489, 0.041), [0.005, 0.013, 0.016])
          oval(pale, light(center, 0.528, 0.045), [0.001, 0.004, 0.008])
        }
        grid(chrome, 12, 8, (u, v) => light(0.712 + 0.28 * u, v, 0.033))
        for (let i = 1; i <= 8; i++)
          pipe(alloy, 0.002, [
            light(0.73 + i * 0.028, 0.05, 0.039),
            light(0.73 + i * 0.028, 0.5, 0.039),
            light(0.73 + i * 0.028, 0.96, 0.039),
          ])
        for (const [radius, mat] of [
          [1, steel],
          [0.89, chrome],
          [0.66, alloy],
        ] as const) {
          pipe(
            mat,
            0.003,
            Array.from({ length: 33 }, (_, i) => {
              const a = (i * Math.PI) / 16
              return light(0.813 + radius * 0.095 * Math.cos(a), 0.47 + radius * 0.37 * Math.sin(a), 0.044)
            }),
          )
        }
        oval(amber, light(0.812, 0.46, 0.04), [0.007, 0.024, 0.015])
        oval(pale, light(0.81, 0.55, 0.047), [0.002, 0.006, 0.01])
        grid(clear, 36, 16, (u, v) => light(u, v, 0.039 + 0.014 * Math.sin(v * Math.PI) ** 0.4))
      } else {
        grid(lens, 24, 4, (u, v) => light(0.058 + 0.88 * u, 0.58 - 0.19 * u + 0.119 * v, 0.037))
        for (let i = 1; i < 18; i++)
          grid(lampRed, 20, 1, (u, v) => light(0.06 + 0.88 * u, 0.051 * i + 0.022 * v, 0.035))
        grid(clear, 30, 9, (u, v) => light(u, v, 0.045))
      }
    }
  }
}
