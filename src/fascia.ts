import { mix, sides, paint, type Builder, type Point } from './model.ts'
import { frontLine, hatchLine, wrap, smooth } from './shell.ts'

type Patch = (u: number, v: number, depth: number) => Point

// Sample all four borders on the same surface as the insert. Closed
// perimeters keep the bevel continuous around the ends of the trim.
export function fascia(b: Builder) {
  const { part, box, grid, pipe, chrome, black, trim, body, alloy, badge, red, lens, oval } = b
  const reflector = paint('#d7dadc', 0.145, 0.83)
  const crystal = paint('#dbedef', 0.123, 0.24)
  crystal.transparent = true
  crystal.opacity = 0.18
  crystal.depthWrite = false
  const lampSeal = paint('#373a3a', 0.64, 0.08)
  const lampBed = paint('#9ba1a2', 0.26, 0.68)
  const lampSilver = paint('#aeb6b5', 0.208, 0.74)
  const lampCap = paint('#6b6d69', 0.29, 0.55)
  const lampAmber = paint('#e18834', 0.29, 0.28)
  const lampCover = paint('#f4f3ef', 0.123, 0.06)
  lampCover.transparent = true
  lampCover.opacity = 0.15
  lampCover.depthWrite = false
  lampCover.forceSinglePass = true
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
    const join = 0.5145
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
      grid(lampSeal, 128, 3, (u, v) => wrap(false, 2 * u - 1, mix(join, 0.517, v)))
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
      const bulge = frontEnd ? 0.011 : 0.018
      grid(pad, 60, 12, (u, v) =>
        strip(u, v, 0.0015 + bulge * (Math.sin(v * Math.PI) * Math.sin(u * Math.PI)) ** 0.35),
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
        // Sweep from the grille-side corner into the shorter turn-signal tip.
        const lamp: Patch = (u, v, d) => {
          const edge = 2 * v - 1
          const t = mix(
            0.447 + 0.064 * v + 0.019 * edge ** 8,
            1.095 - 0.036 * edge ** 4 - 0.013 * edge ** 10,
            u,
          )
          const lower = 0.544 + 0.030 * u + 0.046 * u ** 5
          const upper =
            frontLine(Math.min(t, 0.895)) - 0.007 -
            0.043 * smooth((t - 0.895) / 0.2) - 0.008 * smooth((u - 0.8) / 0.2)
          return wrap(true, s * t, mix(lower, upper, v), d)
        }
        const bed: Patch = (u, v, d) => lamp(mix(0.012, 0.988, u), mix(0.019, 0.981, v), d)
        grid(lampSeal, 66, 26, (u, v) => lamp(u, v, 0.004))
        grid(lampBed, 66, 26, (u, v) => bed(u, v, 0.008))

        // Shallow formed reflectors share the lens with the clear indicator.
        // The small inner cell and wider main cell pick up different highlights.
        for (const [start, end, flutes] of [[0.024, 0.25, 4], [0.252, 0.747, 7]]) {
          const bowl: Patch = (u, v, d) => {
            const h = 2 * v - 1
            const inset = 0.064 * h ** 4
            return bed(mix(start, end, mix(inset, 1 - inset, u)), mix(0.065, 0.944, v), d)
          }
          grid(lampSilver, flutes * 12, 24, (u, v) => {
            const x = 2 * u - 1
            const h = 2 * v - 1
            const ribs = Math.cos(2 * Math.PI * flutes * u + 1.5 * x * h * h)
            const steps = 0.0009 * Math.sin(3 * Math.PI * v + 1.8 * u) * (1 - 0.65 * x * x)
            const depth =
              0.0105 + 0.0042 * x * x + 0.005 * h * h + steps + 0.00063 * ribs * (0.4 + 0.6 * h * h)
            return bowl(u, v, depth)
          })
          grid(reflector, 38, 12, (u, v) => {
            const fluting = 0.00052 * Math.cos(u * 72) + 0.00026 * Math.cos(v * 18)
            const height = mix(0.026, 0.203, v) + 0.024 * Math.sin(u * Math.PI)
            return bowl(mix(0.05, 0.95, u), height, 0.020 + fluting)
          })
          // A spun reflector has radial facets around a recessed bulb shield.
          // Sample the housing surface so the rings follow the swept corner.
          const socket = (a: number, radius: number, depth: number) =>
            bowl(0.51 + 0.36 * radius * Math.cos(a), 0.56 + 0.34 * radius * Math.sin(a), depth)
          grid(reflector, 120, 18, (u, v) => {
            const a = u * 2 * Math.PI
            const r = mix(0.18, 1, v)
            return socket(a, r, 0.014 + 0.0065 * r * r + 0.00042 * r * Math.cos(24 * a))
          })
          for (const [radius, material] of [[0.21, lampBed], [0.30, chrome], [0.96, lampSilver]] as const)
            grid(material, 72, 6, (u, v) => socket(
              u * 2 * Math.PI, radius + 0.036 * Math.cos(v * Math.PI),
              0.0146 + 0.0065 * radius ** 2 + 0.0014 * Math.sin(v * Math.PI),
            ))
          const capSize = (end - start) * 0.034
          oval(lampCap, bowl(0.51, 0.56, 0.017), [0.004, 0.011, capSize])
          oval(alloy, bowl(0.51, 0.56, 0.020), [0.0022, 0.008, capSize * 0.78])
        }
        grid(lampBed, 4, 22, (u, v) => bed(mix(0.746, 0.758, u), mix(0.028, 0.972, v), 0.015))
        const signal: Patch = (u, v, d) => bed(mix(0.759, 0.984, u), mix(0.039, 0.961, v), d)
        grid(lampSilver, 65, 16, (u, v) =>
          signal(u, v, 0.011 + 0.003 * (2 * v - 1) ** 2 + 0.00034 * Math.cos(u * 20 * Math.PI) + 0.00032 * Math.sin(v * 24)),
        )
        oval(lampAmber, signal(0.42, 0.49, 0.016), [0.007, 0.016, 0.012])

        // One shallow outer lens and a dark gasket seated against the body.
        grid(lampCover, 66, 26, (u, v) => {
          const crown = Math.sin(Math.PI * u) * Math.sin(Math.PI * v)
          return lamp(u, v, 0.021 + 0.009 * crown)
        })
        for (const edge of [0, 1]) {
          grid(lampSeal, 66, 3, (u, v) => lamp(u, edge, mix(-0.002, 0.012, v)))
          grid(lampSeal, 26, 3, (u, v) => lamp(edge, u, mix(-0.002, 0.012, v)))
          grid(lampCover, 66, 2, (u, v) => lamp(u, edge, mix(0.012, 0.016, v)))
          grid(lampCover, 26, 2, (u, v) => lamp(edge, u, mix(0.012, 0.016, v)))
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
