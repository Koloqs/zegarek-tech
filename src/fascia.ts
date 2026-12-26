import { mix, sides, paint, type Builder, type Point } from './model.ts'
import { frontLine, hatchLine, wrap, smooth } from './shell.ts'

type Patch = (u: number, v: number, depth: number) => Point

// Sample all four borders on the same surface as the insert. Closed
// perimeters keep the bevel continuous around the ends of the trim.
export function fascia(b: Builder) {
  const { part, box, grid, pipe, chrome, black, trim, steel, body, alloy, badge, red, lens, amber, oval } = b
  const reflector = paint('#d7dadc', 0.145, 0.83)
  const crystal = paint('#dbedef', 0.123, 0.24)
  crystal.transparent = true
  crystal.opacity = 0.18
  crystal.depthWrite = false
  const ruby = paint('#89071a', 0.19, 0.25)
  const outline = (map: Patch, depth: number, r: number, mat = trim) => {
    const points: Point[] = []
    for (let i = 0; i < 36; i++) points.push(map(i / 36, 0, depth))
    for (let i = 0; i < 20; i++) points.push(map(1, i / 20, depth))
    for (let i = 0; i < 36; i++) points.push(map(1 - i / 36, 1, depth))
    for (let i = 0; i <= 20; i++) points.push(map(0, 1 - i / 20, depth))
    pipe(mat, r, points, 128)
  }
  for (const frontEnd of [true, false]) {
    const face = frontEnd ? -1 : 1
    part(
      'Nadwozie',
      frontEnd ? 'Zderzak przedni i atrapa' : 'Zderzak tylny',
      'Osłania zakończenie nadwozia i pochłania część energii drobnych uderzeń.',
      'bt',
      [face * 0.79, -0.08, 0],
    )
    const join = frontEnd ? 0.195 : 0.517
    const shell = (u: number, v: number) => {
      const t = 2 * u - 1
      return wrap(frontEnd, t, mix(0.195, frontEnd ? frontLine(t) : join, v))
    }
    grid(body, 128, 56, shell)
    if (frontEnd) {
      grid(body, 128, 7, (u, v) => {
        const [x, y, z] = shell(u, 1)
        return [x + 0.026 * v, y - 0.004 * v - 0.011 * v ** 3, z * (1 - 0.016 * v)]
      })
    }
    grid(body, 128, 8, (u, v) => {
      const [x, y, z] = shell(u, 0)
      return [
        mix(x, frontEnd ? -1.85 : 1.91, v * v),
        y - 0.012 * Math.sin((v * Math.PI) / 2),
        z * (1 - 0.032 * v),
      ]
    })
    if (frontEnd) {
      // Lower cooling opening, divided by a central painted web.
      const opening: Patch = (u, v, d) => {
        const p = 2 * u - 1
        const width = 0.636 + 0.058 * v - 0.038 * (2 * v - 1) ** 6
        return wrap(true, p * width, 0.259 + 0.095 * v + 0.007 * p * p, d)
      }
      grid(black, 60, 14, (u, v) => opening(u, v, 0.003))
      outline(opening, 0.003, 0.004, body)
      for (const v of [0.32, 0.66])
        grid(trim, 42, 3, (u, h) => opening(0.01 + 0.98 * u, v + 0.043 * h, 0.006 + 0.002 * h))
      for (const x of [-0.32, -0.169, 0.169, 0.32])
        box(trim, [-2.076, 0.308, x], [0.018, 0.081, 0.009], 0.004)
      grid(body, 12, 16, (u, v) =>
        opening(
          0.5 + (u - 0.5) * (0.03 + 0.055 * (2 * v - 1) ** 4),
          v,
          0.006 + 0.014 * Math.sin(u * Math.PI),
        ),
      )
      box(black, [-2.117, 0.438, 0], [0.041, 0.128, 0.536], 0.013)
      badge('ALMERA', [-2.139, 0.438, 0], [0, 0.112, 0.51], true, '#e7e9e9', '#191c21')
      for (const s of sides) {
        const duct: Patch = (u, v, d) => {
          const p = 2 * v - 1
          const t = mix(0.063 + 0.028 * v ** 4 + 0.017 * p ** 6, 0.338 + 0.108 * v - 0.022 * p ** 6, u)
          const y =
            0.527 +
            0.008 * u +
            0.012 * p ** 4 * (1 - u) ** 5 +
            v * (0.116 + 0.048 * (1 - (1 - u) ** 4) + 0.007 * u)
          return wrap(true, s * t, y, d)
        }
        grid(black, 34, 18, (u, v) => duct(u, v, 0.003))
        outline(duct, 0.003, 0.004, trim)
        outline(duct, 0.005, 0.0024, alloy)
        for (const v of [0.12, 0.26, 0.4, 0.55, 0.72, 0.86]) {
          grid(trim, 24, 3, (u, h) => duct(u, v + 0.024 * h, 0.005 + 0.002 * Math.sin(Math.PI * h)))
        }
        grid(chrome, 32, 8, (u, v) => duct(u, 0.438 + 0.091 * v, 0.007 + 0.003 * Math.sin(v * Math.PI)))
        const fog: Patch = (u, v, d) =>
          wrap(
            true,
            s * mix(0.707 + 0.014 * (2 * v - 1) ** 4, 0.903 - 0.018 * (2 * v - 1) ** 4, u),
            0.267 + 0.081 * v + 0.009 * u,
            d,
          )
        grid(reflector, 28, 12, (u, v) => fog(u, v, 0.005 + 0.0009 * Math.cos(u * 64)))
        grid(crystal, 24, 10, (u, v) => fog(u, v, 0.009))
        outline(fog, 0.008, 0.004)
      }
    } else {
      pipe(
        trim,
        0.002,
        Array.from({ length: 81 }, (_, i) => wrap(false, i / 40 - 1, 0.516, 0.001)),
      )
    }
    for (const s of sides) {
      const strip: Patch = (u, v, d) => {
        const t = mix(
          (frontEnd ? 0.605 : 0.55) + 0.028 * (2 * v - 1) ** 4,
          (frontEnd ? 1.171 : 1.256) - 0.014 * (2 * v - 1) ** 4,
          u,
        )
        const y = (frontEnd ? 0.411 : 0.363) + 0.009 * u + v * (0.039 + 0.039 * smooth(u * 2.7))
        return wrap(frontEnd, s * t, y, d)
      }
      const pad = frontEnd ? trim : body
      grid(pad, 60, 12, (u, v) =>
        strip(u, v, 0.0015 + 0.018 * (Math.sin(v * Math.PI) * Math.sin(u * Math.PI)) ** 0.35),
      )
      outline(strip, 0.001, 0.0016, trim)
    }
    part(
      'Nadwozie',
      frontEnd ? 'Reflektory przednie' : 'Lampy tylne',
      frontEnd
        ? 'Oświetlają drogę. Zewnętrzne sekcje sygnalizują skręt.'
        : 'Sygnalizują obecność, skręcanie i hamowanie samochodu.',
      'bt',
      [face * 0.74, 0.36, 0],
    )
    for (const s of sides) {
      if (frontEnd) {
        // One faceted reflector under a continuous lens, plus an outer indicator.
        const lamp: Patch = (u, v, d) => {
          const t = mix(0.423 + 0.068 * v + 0.016 * (v * 2 - 1) ** 6, 1.063 - 0.062 * (v * 2 - 1) ** 4, u)
          const lower = 0.53 + 0.018 * u + 0.041 * u ** 5
          const upper = frontLine(Math.min(t, 1)) - 0.008 + 0.026 * Math.max(0, t - 1)
          return wrap(true, s * t, mix(lower, upper, v), d)
        }
        grid(trim, 54, 22, (u, v) => lamp(u, v, 0.0035))
        grid(reflector, 96, 24, (u, v) => {
          const x = 2 * u - 1,
            h = 2 * v - 1
          const grooves = 0.0017 * Math.cos(u * 106) * (0.35 + Math.abs(h)) + 0.0012 * Math.cos(v * 37)
          return lamp(
            0.012 + 0.976 * u,
            0.032 + 0.936 * v,
            0.0065 + 0.0013 * (x * x + h * h) + grooves * 0.52,
          )
        })
        // Fluted rectangular reflector under one continuous lens.
        const bowl = (u: number, v: number, depth: number) => {
          const x = 2 * u - 1,
            h = 2 * v - 1
          const reach = 1 - 0.129 * h ** 6
          return lamp(0.36 + x * 0.316 * reach, 0.5 + 0.422 * h, depth)
        }
        grid(chrome, 86, 32, (u, v) => {
          const x = 2 * u - 1,
            h = 2 * v - 1
          const relief = 0.00058 * Math.cos(88 * u + 2.4 * h * x) + 0.00038 * Math.sin(37 * v + 3 * x * x)
          return bowl(u, v, 0.0105 + 0.0058 * x * x + 0.004 * h * h + relief)
        })
        for (let j = 1; j <= 20; j++) {
          const u = j / 21
          for (const v of [0.048, 0.779]) {
            grid(alloy, 2, 4, (a, h) =>
              bowl(u + (a - 0.5) * 0.0046, v + 0.165 * h, 0.018 + 0.003 * (2 * h - 1) ** 2),
            )
          }
        }
        outline(bowl, 0.018, 0.0018, steel)
        oval(steel, bowl(0.457, 0.438, 0.013), [0.012, 0.025, 0.031])
        oval(chrome, bowl(0.457, 0.438, 0.018), [0.007, 0.019, 0.026])
        pipe(steel, 0.0022, [bowl(0.457, 0.08, 0.019), bowl(0.457, 0.44, 0.02)])
        pipe(
          trim,
          0.0026,
          Array.from({ length: 16 }, (_, i) => lamp(0.707, i / 15, 0.019)),
        )
        for (let j = 0; j < 12; j++) {
          const u = 0.726 + j * 0.023
          pipe(alloy, 0.0011, [lamp(u, 0.032, 0.016), lamp(u, 0.48, 0.019), lamp(u, 0.968, 0.016)], 5)
        }
        oval(amber, lamp(0.795, 0.46, 0.012), [0.011, 0.024, 0.017])
        for (let j = 0; j < 20; j++) {
          const u = 0.025 + j * 0.034
          pipe(alloy, 0.00065, [lamp(u, 0.025, 0.016), lamp(u, 0.114, 0.021)], 3)
        }
        grid(crystal, 60, 26, (u, v) =>
          lamp(u, v, 0.02 + 0.019 * (Math.sin(u * Math.PI) * Math.sin(v * Math.PI)) ** 0.55),
        )
        // Return the deeper lens to the seal. Otherwise its rim floats
        // in front of the housing when seen from the side.
        for (const edge of [0, 1]) {
          grid(crystal, 60, 2, (u, v) => lamp(u, edge, mix(0.011, 0.02, v)))
          grid(crystal, 26, 2, (u, v) => lamp(edge, u, mix(0.011, 0.02, v)))
        }
        outline(lamp, 0.011, 0.0042)
        for (const end of [0, 1]) {
          grid(trim, 48, 3, (u, v) => lamp(u, end, mix(-0.003, 0.011, v)))
          grid(trim, 24, 3, (u, v) => lamp(end, u, mix(-0.003, 0.011, v)))
        }
      } else {
        const lamp: Patch = (u, v, d) => {
          const t = mix(
            0.545 + 0.23 * v ** 2 + 0.014 * (2 * v - 1) ** 6,
            0.955 + 0.139 * Math.sin(v * Math.PI) ** 0.64 - 0.041 * (1 - v),
            u,
          )
          const low = 0.558 + 0.025 * u + 0.082 * u ** 5
          const high = hatchLine(t) - 0.02 - 0.141 * (1 - u) ** 3
          return wrap(false, s * t, mix(low, high, v), d)
        }
        const cover = (u: number, v: number, d: number) =>
          lamp(u, v, d + 0.016 * (Math.sin(u * Math.PI) * Math.sin(v * Math.PI)) ** 0.7)
        grid(ruby, 52, 30, (u, v) => cover(u, v, 0.006))
        for (let j = 1; j < 25; j++)
          grid(red, 36, 3, (u, v) =>
            cover(0.018 + 0.963 * u, (j + 0.65 * v) / 26, 0.007 + 0.0009 * Math.sin(v * Math.PI)),
          )
        grid(lens, 42, 8, (u, v) =>
          cover(0.022 + 0.956 * u, 0.514 - 0.094 * u + 0.125 * v, 0.01 + 0.00045 * Math.cos(24 * v)),
        )
        grid(crystal, 52, 26, (u, v) => cover(u, v, 0.012))
        outline(lamp, 0.007, 0.004)
      }
    }
  }
}
