import { front, rear, mix, sides, paint, type Builder, type Point } from './model.ts'
import {
  belt,
  sideZ,
  bottom,
  doorTop,
  roofY,
  roofZ,
  sideWindowZ,
  wrap,
  hatchLine,
  bonnet,
  hoodSplit,
  smooth,
} from './shell.ts'
import { fascia } from './fascia.ts'

export function bodywork(b: Builder) {
  const { part, box, oval, pipe, grid, ring, badge, body, trim, black, chrome, glass, amber, alloy } = b
  const sidePart = (name: string, description: string, shift: Point) =>
    part('Nadwozie', name, description, 'bt', shift)
  // Match the exact belt and sill rows used by the painted panels. A shallow
  // bevel keeps the door reveal visible edge-on without a protruding tube.
  const revealFinish = paint('#49484a', 0.72, 0)
  const panelSeam = paint('#696c6d', 0.68, 0.03)
  function doorReveal(s: number, x: number) {
    const strip = (low: number, high: number, rows: number) => {
      grid(revealFinish, 4, rows, (u, v) => {
        const y = mix(low, high, v)
        const offset = (u - 0.5) * 0.0048
        const depth = 0.0008 + 0.00045 * Math.sin(Math.PI * u)
        return [x + offset, y, s * (sideZ(x + offset, y) + depth)]
      })
    }
    const start = bottom(x)
    if (start < 0.311) strip(start, 0.311, 8)
    strip(Math.max(start, 0.311), belt(x), 38)
  }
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
      // Keep identical sample rows on both sides of the arch boundary.
      // Otherwise the web rasterizer can show a hairline across the wing.
      const columns = Math.max(hasArch ? 28 : 4, Math.ceil((right - left) * 103))
      if (!hasArch)
        grid(body, columns, 8, (u, v) => {
          const x = mix(left, right, u),
            y = mix(0.195, 0.311, v)
          return [x, y, s * sideZ(x, y)]
        })
      grid(body, columns, 38, (u, v) => {
        const x = mix(left, right, hasArch ? 0.5 - 0.5 * Math.cos(Math.PI * u) : u)
        const y = mix(hasArch ? Math.max(0.311, bottom(x)) : 0.311, belt(x), v)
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
    // Share vertices along the paint / reveal boundary. A round tube here
    // intersected the wing and disappeared in patches at grazing angles.
    const reveal = hoodSplit + 0.006
    grid(revealFinish, 58, 2, (u, v) => bonnet(u, s * mix(hoodSplit, reveal, v)))
    grid(body, 58, 18, (u, v) => bonnet(u, s * mix(reveal, 1, v)))
    grid(panelSeam, 34, 3, (u, v) => {
      const x = mix(-1.85, -1.498, u)
      const y = mix(0.591, 0.519, u) + 0.009 * u * (1 - u) + 0.0028 * (v - 0.5)
      return [x, y, s * (sideZ(x, y) + 0.0013)]
    })
    oval(trim, [-0.961, 0.743, 0.848 * s], [0.047, 0.025, 0.011])
    oval(amber, [-0.961, 0.743, 0.849 * s], [0.043, 0.021, 0.012])
    sidePart('Błotnik tylny ' + side, 'Łączy bok nadwozia ze słupkiem tylnym i otacza wnękę koła.', [
      0.35,
      0.17,
      0.59 * s,
    ])
    sideSkin(s, 1.285, 1.91)
    grid(panelSeam, 30, 3, (u, v) => {
      const x = mix(1.618, 1.91, u)
      const y = 0.516 + 0.003 * (v - 0.5)
      return [x, y, s * (sideZ(x, y) + 0.0011)]
    })
    if (s > 0) {
      // Flush fuel flap on the left quarter, projected onto the wing.
      const flap: Point[] = []
      for (let i = 0; i <= 80; i++) {
        const a = (i * Math.PI) / 40
        const rounded = (n: number) => Math.sign(n) * Math.abs(n) ** 0.36
        const x = 1.714 + 0.086 * rounded(Math.cos(a)),
          y = 0.716 + 0.078 * rounded(Math.sin(a))
        flap.push([x, y, s * (sideZ(x, y) + 0.0005)])
      }
      pipe(trim, 0.0016, flap, 100)
    }
    grid(body, 36, 22, (u, v) => {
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
      grid(black, 70, 4, (u, v) => {
        const x = axle + 0.355 * Math.cos(u * Math.PI),
          y = 0.311 + 0.355 * Math.sin(u * Math.PI)
        return [x, y, s * mix(0.47, sideZ(x, y) - 0.007, v)]
      })
      // A single rolled arch, including both vertical returns.
      function arch(u: number, v: number): Point {
        const r = mix(0.343, 0.394, v)
        const a = Math.PI * Math.max(0, Math.min(1, (u - 0.1) / 0.8))
        const x = axle + r * Math.cos(a)
        const y = 0.311 + r * Math.sin(a) - 0.116 * Math.max(0, 1 - Math.min(u, 1 - u) * 10)
        const roll = 0.012 * (1 - smooth(v)) - 0.004 * (1 - smooth(v / 0.14))
        return [x, y, s * (sideZ(x, y) + roll + 0.0003)]
      }
      grid(body, 90, 12, arch)
      grid(black, 80, 4, (u, v) => {
        const angle = Math.PI * u
        const radius = mix(0.322, 0.343, v)
        const x = axle + radius * Math.cos(angle),
          y = 0.311 + radius * Math.sin(angle)
        return [x, y, s * (sideZ(x, y) - 0.014 - 0.004 * v)]
      })
      // Close the recess behind the tire against the inner wheelhouse.
      grid(black, 72, 5, (u, v) => {
        const angle = Math.PI * u
        const radius = mix(0.31, 0.355, v)
        const x = axle + radius * Math.cos(angle),
          y = 0.311 + radius * Math.sin(angle)
        return [x, y, s * 0.606]
      })
      for (const end of [0, 1]) {
        grid(trim, 8, 4, (u, v) => {
          const [x, y, z] = arch(end ? 0.9 + 0.1 * u : 0.1 * u, 0)
          return [x, y, mix(z, s * 0.48, v)]
        })
      }
      grid(trim, 90, 3, (u, v) => {
        const [x, y, z] = arch(u, 0)
        return [x, y, z - s * 0.098 * v]
      })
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
      // Hemmed door shell: the visible folded edges, inner stamping and
      // weatherstrip all follow the actual cutout around the rear wheel.
      const inner = (x: number, y: number, d: number): Point => [
        x,
        y,
        s * (sideZ(x, y) - d * (0.046 + 0.015 * smooth((y - 0.21) / 0.25))),
      ]
      const spans = first
        ? [[a, c]]
        : [
            [a, rear - 0.358],
            [rear - 0.358, c],
          ]
      for (const [left, right] of spans) {
        const cutout = left === rear - 0.358
        const base = (u: number) => {
          const x = mix(left, right, cutout ? u * u : u)
          const y = cutout ? 0.311 + Math.sqrt(Math.max(0, 0.358 ** 2 - (x - rear) ** 2)) : 0.195
          return [x, y]
        }
        grid(body, 36, 6, (u, v) => {
          const [x, y] = base(u)
          return inner(x, y, v)
        })
        grid(body, 36, 16, (u, v) => {
          const [x, y] = base(u)
          return inner(x, mix(y, belt(x), v), 1)
        })
        pipe(
          black,
          0.005,
          Array.from({ length: 37 }, (_, i) => {
            const [x, y] = base(i / 36)
            return inner(x, y + 0.011, 0.82)
          }),
        )
      }
      if (!first) grid(body, 6, 6, (u, v) => inner(rear - 0.358, mix(0.195, 0.311, u), v))
      for (const x of [a, c]) {
        grid(body, 36, 6, (u, v) => inner(x, mix(bottom(x), belt(x), u), v))
        pipe(
          black,
          0.005,
          Array.from({ length: 30 }, (_, i) => inner(x, mix(bottom(x), belt(x), i / 29), 0.85)),
        )
      }
      grid(trim, 42, 5, (u, v) => {
        const x = mix(a, c, u)
        return inner(x, belt(x), v)
      })
      const catchY = first ? 0.718 : 0.775
      box(trim, [c, catchY, s * (sideZ(c, catchY) - 0.028)], [0.005, 0.074, 0.036], 0.002)
      for (const y of [catchY - 0.026, catchY + 0.026])
        b.cylinder(b.steel, [c + 0.003, y, s * (sideZ(c, catchY) - 0.03)], 0.005, 0.004, 'x', 8)
      for (const y of [0.394, 0.748]) box(body, [a + 0.016, y, s * 0.784], [0.053, 0.048, 0.045], 0.009)
      const start = (v: number) => (first ? mix(a, -0.155, v) : mix(a, 0.324, v))
      const end = (v: number) => (first ? mix(c, 0.318, v) : mix(c, 1.285, v))
      const windowPoint = (u: number, v: number, offset = 0): Point => {
        const inset = first ? 0.08 * v ** 5 : 0.079 * (1 - v) ** 6 + 0.175 * v ** 5
        const x = mix(start(v) + (first ? inset : 0), end(v) - (first ? 0 : inset * u ** 3), u),
          y = mix(belt(x), doorTop(mix(start(1), end(1), u)), v)
        return [x, y, s * (sideWindowZ(x, y) + offset)]
      }
      const lo = first ? 0.04 : 0.025,
        hi = first ? 0.963 : 0.947
      // Four ruled strips go from the glass perimeter to the door
      // perimeter. The corner samples match on both neighbouring strips.
      const pane = (u: number, v: number): Point => windowPoint(mix(lo, hi, u), mix(0.042, 0.94, v), 0.003)
      grid(glass, 42, 24, pane)
      for (const edge of [0, 1]) {
        for (const lateral of [true, false]) {
          grid(body, lateral ? 24 : 42, 6, (u, v) => {
            const [px, py] = lateral ? pane(edge, u) : pane(u, edge)
            const x = lateral ? (edge ? end(u) : start(u)) : mix(start(edge), end(edge), u)
            const y = lateral
              ? mix(belt(x), doorTop(edge ? end(1) : start(1)), u)
              : edge
                ? doorTop(x)
                : belt(x)
            const a = mix(px, x, v),
              h = mix(py, y, v)
            return [a, h, s * sideWindowZ(a, h)]
          })
        }
      }
      const topEdge = (u: number): Point => {
        const x = mix(start(1), end(1), u),
          y = doorTop(x)
        return [x, y, s * (sideWindowZ(x, y) + 0.0005)]
      }
      pipe(
        trim,
        0.00155,
        Array.from({ length: 43 }, (_, i) => topEdge(i / 42)),
      )
      const frameEdges = [
        topEdge,
        ...[false, true].map((atEnd) => (u: number): Point => {
          const x = atEnd ? end(u) : start(u)
          const y = mix(belt(x), doorTop(atEnd ? end(1) : start(1)), u)
          return [x, y, s * sideWindowZ(x, y)]
        }),
      ]
      for (const edge of frameEdges) {
        grid(trim, 38, 5, (u, v) => {
          const [x, y, z] = edge(u)
          return [x, y, z - s * v * 0.029]
        })
        pipe(
          black,
          0.007,
          Array.from({ length: 35 }, (_, i) => {
            const [x, y, z] = edge(i / 34)
            return [x, y, z - s * 0.028]
          }),
        )
      }
      const edges = [
        (t: number) => pane(t, 0),
        (t: number) => pane(t, 1),
        (t: number) => pane(0, t),
        (t: number) => pane(1, t),
      ]
      for (const edge of edges) {
        pipe(
          trim,
          0.011,
          Array.from({ length: 26 }, (_, i) => edge(i / 25)),
        )
        oval(trim, edge(0), [0.011, 0.011, 0.011])
        oval(trim, edge(1), [0.011, 0.011, 0.011])
      }
      if (!first) {
        pipe(trim, 0.011, [pane(0.737, 0), pane(0.773, 0.5), pane(0.81, 1)])
        pipe(
          trim,
          0.0026,
          Array.from({ length: 24 }, (_, i) => {
            const v = i / 23
            const x = end(v)
            const rim = mix(belt(x), doorTop(end(1)), v)
            return [x, rim, s * (sideWindowZ(x, rim) + 0.002)] as Point
          }),
        )
        doorReveal(s, c)
      }
      grid(trim, 6, 26, (u, v) => {
        const [px, py] = pane(first ? 1 : 0, v)
        const x = mix(px, first ? end(v) : start(v), u)
        const y = mix(py, mix(belt(x), doorTop(first ? end(1) : start(1)), v), u)
        return [x, y, s * (sideWindowZ(x, y) + 0.0045)]
      })
      const endStrip = first ? c : 0.932
      grid(trim, 54, 14, (u, v) => {
        const p = 2 * v - 1
        const x = mix(
          a + (first ? 0.107 + 0.056 * p ** 4 : 0.004),
          endStrip - (first ? 0.004 : 0.013 + 0.035 * p ** 4),
          u,
        )
        const y = 0.407 + v * 0.072 + 0.012 * (x + 0.72)
        const taper = Math.min(1, first ? u * 8 : (1 - u) * 8)
        return [x, y, s * (sideZ(x, y) + 0.001 + 0.017 * Math.sqrt(Math.sin(v * Math.PI)) * smooth(taper))]
      })
      const handle = first ? c - 0.17 : c - 0.213
      const h = belt(handle) - 0.137
      const z = sideZ(handle, h)
      const recess = (u: number, v: number, d: number): Point => {
        const angle = 2 * Math.PI * u
        const x = handle + 0.089 * v * Math.cos(angle)
        const y = h + 0.043 * v * Math.sin(angle)
        return [x, y, s * (sideZ(x, y) + d)]
      }
      grid(black, 48, 8, (u, v) => recess(u, v, 0.001 + 0.004 * v ** 3))
      pipe(
        body,
        0.004,
        Array.from({ length: 49 }, (_, i) => recess(i / 48, 1, 0.003)),
      )
      box(alloy, [handle + 0.003, h + 0.009, s * (z + 0.012)], [0.132, 0.032, 0.024], 0.012, [
        -0.17 * s,
        0,
        0,
      ])
      box(chrome, [handle + 0.003, h + 0.013, s * (z + 0.024)], [0.118, 0.005, 0.003], 0.001)
      if (first) oval(chrome, [handle - 0.064, h - 0.009, s * (z + 0.015)], [0.009, 0.009, 0.003])
      doorReveal(s, a)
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
        pipe(trim, 0.028, [
          [-0.648, 0.918, s * 0.755],
          [-0.625, 0.935, s * 0.92],
        ])
        grid(trim, 8, 6, (u, v) => windowPoint(u * 0.165 * (1 - v), v * 0.56, 0.012))
        oval(trim, [-0.677, 0.942, s * 0.794], [0.055, 0.04, 0.028])
        // Tapered exterior shell with a rubber surround and recessed mirror.
        const mirror = (u: number, r: number, depth: number): Point => {
          const a = u * Math.PI * 2
          const round = (v: number) => Math.sign(v) * Math.abs(v) ** 0.74
          const dy = 0.065 * round(Math.sin(a)) * r,
            dz = 0.125 * round(Math.cos(a)) * r
          return [-0.569 - 0.23 * dz - depth, 0.978 + dy + 0.08 * dz, s * (0.959 + dz)]
        }
        grid(body, 56, 22, (u, v) =>
          mirror(u, Math.sin((v * Math.PI) / 2), 0.012 + 0.136 * Math.cos((v * Math.PI) / 2)),
        )
        grid(black, 56, 6, (u, v) => mirror(u, 1 - 0.112 * v, 0.012 - 0.024 * Math.sin((v * Math.PI) / 2)))
        grid(chrome, 56, 10, (u, v) => mirror(u, 0.889 * v, -0.004 + 0.005 * v * v))
        pipe(
          black,
          0.004,
          Array.from({ length: 49 }, (_, i) => mirror(i / 48, 1, 0.012)),
        )
      }
    }
    sidePart('Próg ' + side, 'Usztywnia dolną krawędź otworów drzwiowych.', [0, -0.31, s * 0.54])
    box(body, [0.05, 0.192, s * 0.772], [1.85, 0.069, 0.085], 0.029)
  }
  sidePart(
    'Dach i słupki',
    'Dach zamyka kabinę, a słupki przenoszą obciążenia na dolną część nadwozia.',
    [0.12, 0.91, 0],
  )
  const roof = (u: number, v: number): Point => {
    const x = mix(-0.155, 1.57, u),
      t = v * 2 - 1
    return [
      x - 0.047 * (1 - t * t) * (1 - u) ** 6,
      roofY(x) + mix(0.014, 0.021, u) * (1 - t * t) + 0.024 * Math.sin(u * Math.PI) * (1 - t ** 10),
      roofZ(x) * t,
    ]
  }
  // The gutter insert occupies its own strip of the roof surface.
  grid(body, 72, 56, (u, v) => roof(u, mix(0.037, 0.963, v)))
  for (const s of sides) {
    grid(revealFinish, 72, 3, (u, v) => {
      const [x, y, z] = roof(u, 0.5 + s * mix(0.463, 0.469, v))
      return [x, y - 0.0007 * Math.sin(Math.PI * v), z]
    })
    grid(body, 72, 6, (u, v) => roof(u, 0.5 + s * mix(0.469, 0.5, v)))
    grid(body, 60, 8, (u, v) => {
      const x = mix(-0.155, 1.285, u),
        y = mix(doorTop(x), roofY(x), v)
      return [x, y, s * sideWindowZ(x, y)]
    })
    // The A-pillar rolls from the windscreen seal into the door reveal.
    grid(body, 40, 14, (u, v) => {
      const x = mix(-0.79, -0.155, u)
      const y = mix(belt(-0.79), doorTop(-0.155), u)
      const crown = Math.sin(Math.PI * v) * Math.sin(Math.PI * u) ** 0.43
      return [
        mix(x, mix(-0.795, -0.155, u) - 0.032 * Math.sin(Math.PI * u), v) - 0.011 * crown,
        mix(y, mix(0.907, 1.356, u), v) + 0.007 * crown,
        s * (mix(sideWindowZ(x, y), mix(0.757, 0.59, u), v) + 0.011 * crown),
      ]
    })
    // B-pillar and seat belt remain on the stationary structure.
    const pillar = (u: number, v: number): Point => {
      const y = mix(0.216, 1.395, u)
      const x = 0.263 + 0.058 * smooth((y - 0.927) / 0.46)
      const z = y < belt(x) ? sideZ(x, y) - 0.093 : sideWindowZ(x, y) - 0.093
      return [
        x + (0.072 - 0.021 * u) * Math.cos(2 * Math.PI * v),
        y,
        s * (z + 0.037 * Math.sin(2 * Math.PI * v)),
      ]
    }
    grid(trim, 44, 24, pillar)
    for (const dx of [-0.045, 0.045])
      pipe(
        trim,
        0.012,
        Array.from({ length: 30 }, (_, i) => {
          const [x, y, z] = pillar(i / 29, 0.25)
          return [x + dx, y, z]
        }),
      )
    grid(black, 32, 5, (u, v) => {
      const [x, y, z] = pillar(0.12 + 0.754 * u, 0.75)
      return [x + (v - 0.5) * 0.046, y, z - s * 0.007]
    })
    for (const y of [0.27, 0.88]) {
      const [x, h, z] = pillar(y, 0.75)
      box(trim, [x, h, z], [0.064, 0.042, 0.022])
    }
    pipe(
      body,
      0.027,
      Array.from({ length: 35 }, (_, i) => {
        const x = mix(-0.11, 1.28, i / 34)
        return [x, roofY(x) - 0.027, s * (roofZ(x) - 0.054)]
      }),
    )
    box(trim, [0.086, 0.236, 0.713 * s], [1.87, 0.09, 0.095], 0.031)
  }
  grid(b.fabric, 28, 32, (u, v) => {
    const [x, y, z] = roof(u, v)
    return [x, y - 0.031, z * 0.948]
  })
  pipe(black, 0.0045, [
    [1.04, 1.469, 0],
    [1.323, 1.649, 0],
  ])
  oval(black, [1.04, 1.454, 0], [0.055, 0.024, 0.027])
  pipe(trim, 0.011, [
    [1.04, 1.461, 0],
    [1.083, 1.491, 0],
  ])
  oval(black, [1.323, 1.649, 0], [0.0075, 0.0075, 0.0075])
  sidePart('Szyba przednia', 'Osłania kabinę i zapewnia kierowcy widoczność.', [-0.57, 0.49, 0])
  grid(trim, 50, 5, (u, v) => {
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
      mix(-0.795, -0.155, v) -
        0.069 * (1 - t * t) * (1 - v) -
        0.047 * (1 - t * t) * v -
        (0.045 - 0.013 * t * t) * Math.sin(Math.PI * v),
      mix(0.907, 1.356, v) + mix(0.021, 0.014, v) * (1 - t * t),
      t * mix(0.757, 0.59, v),
    ]
  }
  grid(glass, 60, 32, wind)
  // Inner ceramic border and rubber gasket follow the compound glass contour.
  const border = (u: number, v: number): Point => {
    const [x, y, z] = wind(u, v)
    return [x + 0.001, y - 0.001, z]
  }
  for (const edge of [0, 1]) {
    grid(trim, 60, 4, (u, v) => {
      const t = 2 * u - 1
      return border(u, edge ? 1 - v * (0.034 + 0.041 * t ** 10) : v * (0.064 + 0.047 * t ** 10))
    })
    grid(trim, 32, 3, (u, v) => border(edge ? 1 - 0.022 * v : 0.022 * v, u))
  }
  for (const s of [0, 1]) {
    pipe(
      trim,
      0.005,
      Array.from({ length: 19 }, (_, i) => wind(i / 18, s)),
    )
    pipe(
      trim,
      0.005,
      Array.from({ length: 11 }, (_, i) => wind(s, i / 10)),
    )
    for (const edge of [0, 1]) oval(trim, wind(s, edge), [0.005, 0.005, 0.005])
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
  grid(body, 58, 108, (u, v) => bonnet(u, hoodSplit * (2 * v - 1)))
  for (const sign of sides) {
    grid(body, 58, 8, (u, v) => {
      const [x, y, z] = bonnet(u, sign * hoodSplit)
      return [x, y - 0.016 * Math.sin((v * Math.PI) / 2), z - sign * 0.018 * v * v]
    })
    pipe(
      body,
      0.012,
      Array.from({ length: 34 }, (_, i) => {
        const [x, y, z] = bonnet(i / 33, sign * 0.787)
        return [x, y - 0.019, z]
      }),
    )
    box(b.steel, [-0.828, 0.889, 0.591 * sign], [0.093, 0.022, 0.038], 0.006)
  }
  grid(trim, 30, 18, (u, v) => {
    const [x, y, z] = bonnet(0.095 + 0.78 * u, (v - 0.5) * 1.41)
    return [x, y - 0.012, z]
  })
  // Paint and reveal meet along the same rolled leading edge.
  const hoodLip = (u: number, v: number): Point => {
    const [x, y, z] = bonnet(0, hoodSplit * (2 * u - 1))
    return [x - 0.003 * Math.sin(v * Math.PI), y - 0.007 * v, z]
  }
  grid(body, 108, 4, (u, v) => hoodLip(u, 0.64 * v))
  grid(panelSeam, 108, 3, (u, v) => hoodLip(u, mix(0.64, 1, v)))
  for (const s of sides) {
    oval(black, bonnet(0.884, s * 0.462), [0.014, 0.006, 0.009])
  }
  const [badgeX, badgeY] = bonnet(0.049, 0)
  const tilt = 0.74
  for (const [mat, r, offset] of [
    [trim, 0.008, 0],
    [chrome, 0.005, 0.004],
  ] as const) {
    ring(mat, [badgeX - 0.006 - offset, badgeY + 0.009 + offset, 0], 0.044, r, 'x').rotation.set(
      0,
      Math.PI / 2,
      -tilt,
      'ZYX',
    )
  }
  badge(
    'NISSAN',
    [badgeX - 0.014, badgeY + 0.019, 0],
    [0, 0.029, 0.121],
    true,
    '#77797a',
    '#ffffff',
  ).rotation.set(0, -Math.PI / 2, -tilt, 'ZYX')
  part(
    'Nadwozie',
    'Klapa bagażnika',
    'Otwiera dostęp do przestrzeni bagażowej wraz z tylną szybą.',
    'bt',
    [0.98, 0.44, 0],
    [1.57, 1.362, 0],
    { joint: 'Bagażnik', axis: 'z', angle: 1.57 },
  )
  const hatch = (u: number, v: number): Point => {
    const t = u * 2 - 1
    const [x0, , z0] = wrap(false, t, hatchLine(t))
    const x = mix(1.91, 1.57, v)
    const y = mix(belt(x), roofY(x), v)
    return [
      mix(x0, 1.57, v) + 0.032 * Math.sin(Math.PI * v) * (1 - t ** 4),
      y + mix(0.024, 0.021, v) * (1 - t * t),
      mix(z0, roofZ(1.57) * t, v) + t * (sideWindowZ(x, y) - mix(sideZ(1.91, 0.95), roofZ(1.57), v)),
    ]
  }
  const rearWindow = (u: number, v: number): Point => {
    const lip = 0.059 + 0.081 * (2 * v - 1) ** 6
    return hatch(mix(lip, 1 - lip, u), mix(0.089, 0.887, v))
  }
  grid(glass, 32, 18, rearWindow)
  for (const end of [0, 1]) {
    for (const vertical of [false, true]) {
      const along = (t: number): Point => (vertical ? rearWindow(end, t) : rearWindow(t, end))
      const surround = (t: number, v: number): Point => {
        const inner = along(t),
          outer = vertical ? hatch(end, t) : hatch(t, end)
        return [mix(inner[0], outer[0], v), mix(inner[1], outer[1], v), mix(inner[2], outer[2], v)]
      }
      const seam = vertical ? 1 : end ? 0.943 : 0.953
      grid(body, 48, 6, (u, v) => surround(u, seam * v))
      if (!vertical) grid(panelSeam, 48, 3, (u, v) => surround(u, mix(seam, 1, v)))
      pipe(
        trim,
        0.009,
        Array.from({ length: 40 }, (_, i) => along(i / 39)),
      )
      for (const i of [0, 1]) oval(trim, along(i), [0.009, 0.009, 0.009])
    }
  }
  for (const end of [0, 1]) {
    pipe(
      body,
      0.005,
      Array.from({ length: 20 }, (_, i) => hatch(end, i / 19)),
    )
  }
  pipe(trim, 0.009, [hatch(0.52, 0.04), hatch(0.42, 0.135), hatch(0.19, 0.178)])
  oval(black, hatch(0.52, 0.04), [0.023, 0.022, 0.022])

  box(b.red, hatch(0.5, 0.896), [0.018, 0.017, 0.244], 0.007)
  // Recessed plate pocket. Its rim blends into the outer tailgate skin.
  const gate = (u: number, v: number): Point => {
    const t = 2 * u - 1
    const y = mix(0.517, hatchLine(t), v)
    const [x, , z] = wrap(false, t, y)
    const pocket =
      smooth((0.336 - Math.abs(z)) / 0.07) * smooth((y - 0.562) / 0.052) * smooth((0.831 - y) / 0.051)
    return [x - 0.035 * pocket, y, z]
  }
  grid(body, 112, 46, gate)
  grid(body, 76, 6, (u, v) => {
    const [x, y, z] = gate(u, 0)
    return [x - 0.032 * v, y + 0.005 * v * v, z * (1 - v * 0.032)]
  })
  box(trim, [1.957, 0.734, 0], [0.045, 0.319, 0.8], 0.022)
  box(black, [1.93, 0.638, 0], [0.025, 0.07, 0.159], 0.012)
  box(trim, [2.009, 0.692, 0], [0.021, 0.136, 0.536], 0.01)
  badge('ALMERA', [2.021, 0.692, 0], [0, 0.11, 0.512], false, '#e7e9e9', '#191c21')
  box(trim, [2.033, 0.817, 0], [0.044, 0.045, 0.58], 0.021)
  ring(chrome, [2.035, 0.893, 0], 0.042, 0.006, 'x')
  badge('NISSAN', [2.043, 0.893, 0], [0, 0.029, 0.114], false, '#727374', '#ffffff')
  badge(
    'Almera',
    [2.025, 0.8, -0.362],
    [0, 0.028, 0.113],
    false,
    '#dedddb',
    '#515257',
    false,
    Math.PI / 2 + 0.065,
  )
  fascia(b)
}
