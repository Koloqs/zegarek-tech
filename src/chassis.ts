import * as T from 'three'
import sector from './wheelCover.json' with { type: 'json' }
import { front, rear, sides, type Builder, type Point } from './model.ts'

const golfFront = -1.25
const golfRear = 1.328

export function chassis(b: Builder, variant: boolean | 'golf' = false) {
  const c3 = variant === true
  const golf = variant === 'golf'
  const {
    part,
    box,
    oval,
    cylinder,
    ring,
    pipe,
    grid,
    alloy,
    chrome,
    steel,
    black,
    trim,
    rubber,
    red,
    gold,
  } = b
  const axles = golf ? [golfFront, golfRear] : [front, rear]
  for (const x of axles) {
    const leading = x === axles[0]
    for (const s of sides) {
      const label = (leading ? 'przód' : 'tył') + (s > 0 ? ' · lewa strona' : ' · prawa strona')
      const z = s * (golf ? 0.765 : leading ? 0.735 : 0.7275)
      const outward = (d: number) => z + s * d
      const center: Point = [x, 0.311, z]
      part(
        'Zawieszenie',
        'Koło · ' + label,
        golf
          ? 'Opona przenosi siły między drogą a samochodem. Srebrna obręcz ze stopu lekkiego ma pięć par smukłych ramion.'
          : c3 ? 'Opona 175/65 R14 przenosi siły między nawierzchnią a kołem.' : 'Opona przenosi siły między drogą a autem. Dla hatchbacka przyjęto ogumienie 185/65 R15 i poglądowy wzór kołpaka.',
        'gi#page=43',
        [x * 0.23, -0.14, s * 1.14],
      )
      grid(rubber, 96, 40, (u, v) => {
        const angle = u * Math.PI * 2
        const l = Math.sin(v * 2 * Math.PI),
          m = Math.cos(v * 2 * Math.PI)
        const r = 0.248 + 0.062 * Math.sign(m) * Math.abs(m) ** 0.55
        return [
          x + r * Math.cos(angle),
          0.311 + r * Math.sin(angle),
          z + 0.0925 * Math.sign(l) * Math.abs(l) ** 0.52,
        ]
      })
      for (const r of [0.207, 0.216, 0.22, 0.266, 0.275]) ring(trim, [x, 0.311, outward(0.094)], r, 0.0022)
      for (let j = -2; j <= 2; j++) ring(black, [x, 0.311, outward(0.029 * j)], 0.309, 0.0036)
      for (let j = 0; j < 68; j++) {
        const a = (j * Math.PI) / 34
        for (const sign of sides) {
          const tread: Point[] = []
          for (const [angle, r, d] of [
            [a, 0.31, 0],
            [a + 0.023, 0.31, 0.045],
            [a + 0.032, 0.305, 0.074],
            [a + 0.035, 0.287, 0.09],
            [a + 0.029, 0.276, 0.092],
          ])
            tread.push([x + r * Math.cos(angle), 0.311 + r * Math.sin(angle), outward(sign * d)])
          pipe(black, 0.0019, tread, 6)
        }
      }
      grid(steel, 56, 1, (u, v) => [
        x + 0.187 * Math.cos(u * 2 * Math.PI),
        0.311 + 0.187 * Math.sin(u * 2 * Math.PI),
        z + 0.168 * (v - 0.5),
      ])
      for (const d of [0.079, -0.078]) ring(alloy, [x, 0.311, outward(d)], 0.191, 0.012)
      ring(steel, [x, 0.311, outward(0.09)], 0.199, 0.003)
      ring(alloy, [x, 0.311, outward(0.09)], 0.192, 0.004)
      cylinder(black, [x + 0.157, 0.311 + 0.072, outward(0.091)], 0.006, 0.028, 'z', 12)
      ring(steel, [x + 0.157, 0.311 + 0.072, outward(0.104)], 0.005, 0.0015)
      if (!golf) cylinder(alloy, [x, 0.311, outward(0.076)], 0.079, 0.039, 'z')
      if (golf) {
        golfAlloy(b, center, s)
      } else if (c3) {
        cylinder(black, [x, 0.311, outward(0.071)], 0.186, 0.012, 'z', 64)
        for (let j = 0; j < 16; j++) {
          const geo = new T.BufferGeometry()
          geo.setAttribute('position', new T.Float32BufferAttribute(sector.positions, 3))
          geo.setIndex(sector.indices.slice())
          geo.computeVertexNormals()
          geo.rotateZ(j * Math.PI / 8)
          if (s < 0) geo.rotateY(Math.PI)
          b.mesh(geo, alloy, center)
        }
        cylinder(alloy, [x, 0.311, outward(0.098)], 0.045, 0.016, 'z', 48)
        ring(steel, [x, 0.311, outward(0.106)], 0.04, 0.001)
        for (const y of [0.304, 0.318])
          for (const side of sides)
            box(chrome,[x + side*0.012,y,outward(0.108)],[0.029,0.005,0.004],0.001,[0,0,-side*0.43])
      } else {
        // Sculpted five-spoke wheel cover over a steel rim.
        cylinder(trim, [x, 0.311, outward(0.059)], 0.183, 0.013, 'z', 56)
        for (let j = 0; j < 12; j++) {
          const a = (j * Math.PI) / 6
          cylinder(
            black,
            [x + 0.153 * Math.cos(a), 0.311 + 0.153 * Math.sin(a), outward(0.067)],
            0.022,
            0.003,
            'z',
            20,
          )
        }
        for (let j = 0; j < 5; j++) {
          const spoke = (u: number, v: number, depth = 0): Point => {
            const t = v * 2 - 1
            const a =
              (j * Math.PI * 2) / 5 +
              t * (0.629 - 0.405 * Math.sin(u * Math.PI) ** 0.36 - 0.04 * Math.sin(u * Math.PI * 2))
            const r = 0.06 + 0.129 * u
            const crown = 0.009 * Math.sin(u * Math.PI)
            const bevel = 0.007 * (1 - Math.sqrt(Math.max(0, 1 - t ** 6)))
            return [
              x + r * Math.cos(a),
              0.311 + r * Math.sin(a),
              outward(0.098 - 0.007 * u + crown - bevel - depth),
            ]
          }
          grid(alloy, 26, 18, spoke)
          for (const v of [0, 1]) grid(steel, 26, 3, (u, h) => spoke(u, v, h * 0.017))
        }
        for (let j = 0; j < 4; j++) {
          const a = (j * Math.PI) / 2 + 0.785
          const p: Point = [x + 0.051 * Math.sin(a), 0.311 + 0.051 * Math.cos(a), outward(0.1)]
          cylinder(trim, p, 0.013, 0.006, 'z')
          cylinder(chrome, p, 0.009, 0.012, 'z', 6)
        }
        ring(alloy, [x, 0.311, outward(0.094)], 0.185, 0.004)
        ring(steel, [x, 0.311, outward(0.095)], 0.075, 0.0015)
        ring(trim, [x, 0.311, outward(0.097)], 0.035, 0.0016)
        ring(chrome, [x, 0.311, outward(0.1)], 0.031, 0.003)
        box(steel, [x, 0.311, outward(0.1)], [0.065, 0.016, 0.005])
        b.badge(
          'NISSAN',
          [x, 0.311, outward(0.104)],
          [0, 0.014, 0.062],
          false,
          '#62605e',
          '#fafafa',
          false,
          s > 0 ? 0 : Math.PI,
        )
      }
      if (c3 && !leading) {
        part('Hamulce', 'Bęben hamulcowy · ' + label, 'Szczęki dociskane od środka do bębna spowalniają tylne koło.', 'br', [0.18, 0, s*0.71])
        cylinder(steel, center, 0.113, 0.05, 'z', 64)
        ring(trim,[x,0.311,outward(0.024)],0.106,0.006)
        cylinder(alloy,[x,0.311,outward(0.026)],0.06,0.012,'z')
      } else {
        part(
          'Hamulce',
          'Tarcza hamulcowa · ' + label,
          'Obraca się z piastą. Tarcie klocków o jej powierzchnie zamienia energię ruchu w ciepło.' +
            (leading ? ' Kanały między powierzchniami roboczymi ułatwiają chłodzenie.' : ''),
          leading ? 'br#page=27' : 'br#page=35',
          [x * 0.08, 0, s * 0.71],
        )
        if (leading) {
          for (const sign of sides)
            cylinder(steel, [x, 0.311, z + sign * 0.009], golf ? 0.14 : 0.135, 0.006, 'z', 64)
          for (let i = 0; i < 32; i++) {
            const a = (i * Math.PI) / 16
            box(trim, [x + 0.103 * Math.sin(a), 0.311 + 0.103 * Math.cos(a), z], [0.004, 0.06, 0.012], 0, [
              0,
              0,
              -a,
            ])
          }
        } else cylinder(steel, center, golf ? 0.116 : 0.127, 0.013, 'z', 64)
        const face = leading ? 0.012 : 0.0065
        const bolts = golf ? 5 : 4
        const grooves = golf && !leading ? [0.065, 0.069, 0.087, 0.108, 0.112] : [0.069, 0.071, 0.089, 0.119, 0.123]
        for (const sign of sides) {
          for (const r of grooves)
            ring(alloy, [x, 0.311, z + face * sign], r, 0.0005)
          for (let i = 0; i < bolts; i++) {
            const a = golf ? i * 2 * Math.PI / bolts : (i * Math.PI) / 2 + 0.785
            cylinder(
              black,
              [x + 0.051 * Math.sin(a), 0.311 + 0.051 * Math.cos(a), z + sign * 0.026],
              0.008,
              0.002,
              'z',
              14,
            )
          }
        }
        cylinder(steel, center, 0.065, 0.052, 'z')
        cylinder(trim, center, 0.038, 0.057, 'z')
        ring(chrome, [x, 0.311, outward(0.029)], 0.035, 0.002)
        part(
          'Hamulce',
          'Zacisk i klocki · ' + label,
          'Tłoczek pod wpływem ciśnienia płynu dociska klocki do obu stron tarczy.',
          leading ? 'br#page=27' : 'br#page=35',
          [x * 0.23, 0.17, s * 0.46],
        )
        const gap = face + 0.005
        const caliper = golf ? b.casting : red
        const caliperX = golf && !leading ? x - 0.008 : x
        for (const sign of sides) {
          box(black, [caliperX + 0.098, 0.311, z + sign * gap], [0.041, 0.099, 0.009], 0.004)
          box(steel, [caliperX + 0.101, 0.311, z + sign * (gap + 0.008)], [0.046, 0.111, 0.007], 0.003)
          box(caliper, [caliperX + 0.118, 0.311 + sign * 0.048, z], [0.061, 0.026, 0.097], 0.011)
          cylinder(alloy, [caliperX + 0.126, 0.311 + sign * 0.049, outward(0.049)], 0.008, 0.007, 'z', 6)
          cylinder(steel, [caliperX + 0.112, 0.311 + sign * 0.05, outward(-0.056)], 0.009, 0.017, 'z')
        }
        box(caliper, [caliperX + 0.124, 0.311, z], [0.043, 0.123, 0.093], 0.017)
        box(caliper, [caliperX + 0.105, 0.311, outward(0.037)], [0.051, 0.095, 0.023], 0.011)
        cylinder(steel, [caliperX + 0.106, 0.311, outward(-0.05)], 0.029, 0.049, 'z')
        ring(trim, [caliperX + 0.106, 0.311, outward(-0.073)], 0.025, 0.003)
        cylinder(alloy, [caliperX + 0.107, 0.311, outward(-0.079)], 0.009, 0.016, 'z', 6)
        for (let i = -1; i <= 1; i++)
          box(trim, [caliperX + 0.104, 0.311 + 0.014 * i, outward(0.049)], [0.03, 0.004, 0.002], 0)
      }
      part(
        'Zawieszenie',
        'Piasta · ' + label,
        'Łożysko pozwala obracać kołu względem nieruchomych elementów zawieszenia.',
        'ax',
        [x * 0.08, -0.13, s * 0.26],
      )
      cylinder(steel, [x, 0.311, s * (golf ? 0.684 : 0.649)], 0.074, 0.095, 'z')
      cylinder(black, [x, 0.311, s * (golf ? 0.675 : 0.64)], 0.045, 0.136, 'z')
      part(
        'Zawieszenie',
        'Amortyzator · ' + label,
        'Tłumi kołysanie po najechaniu na nierówność i pomaga utrzymać kontakt koła z drogą.',
        'su',
        [x * 0.27, 0.42, s * 0.29],
      )
      if (golf && !leading) {
        pipe(trim, 0.027, [[x + 0.095, 0.295, s * 0.671], [x + 0.11, 0.487, s * 0.645]], 4)
        pipe(chrome, 0.012, [[x + 0.11, 0.484, s * 0.645], [x + 0.13, 0.685, s * 0.619]], 4)
        cylinder(trim, [x + 0.095, 0.295, s * 0.671], 0.025, 0.056, 'z')
        box(steel, [x + 0.13, 0.687, s * 0.619], [0.098, 0.023, 0.09], 0.015)
      } else {
        cylinder(trim, [x, 0.445, s * 0.57], 0.034, 0.34)
        cylinder(chrome, [x, 0.649, s * 0.57], 0.016, 0.208)
        for (const h of [0.496, 0.754]) cylinder(steel, [x, h, s * 0.57], 0.088, 0.021)
      }
      part(
        'Zawieszenie',
        'Sprężyna · ' + label,
        'Ugina się pod obciążeniem, magazynuje energię i podpiera nadwozie.',
        'su',
        [x * 0.21, 0.65, s * 0.71],
      )
      const separateSpring = golf && !leading
      const springX = separateSpring ? x - 0.15 : x
      const springZ = s * (separateSpring ? 0.496 : 0.57)
      if (separateSpring)
        for (const y of [0.267, 0.497]) cylinder(trim, [springX, y, springZ], 0.078, 0.021)
      pipe(
        golf ? steel : gold,
        0.009,
        Array.from({ length: 105 }, (_, i) => [
          springX + 0.067 * Math.sin(i * 0.39),
          (separateSpring ? 0.28 : 0.506) + i * (separateSpring ? 0.00195 : 0.0023),
          springZ + 0.067 * Math.cos(i * 0.39),
        ]),
      )
      if (leading) {
        part(
          'Zawieszenie',
          'Wahacz dolny · ' + label,
          'Prowadzi dolny punkt zwrotnicy podczas pracy zawieszenia.',
          'su',
          [-0.27, -0.34, s * 0.29],
        )
        for (const [offset, z] of [
          [-0.16, 0.32],
          [0.23, 0.33],
          [0, 0.61],
        ]) {
          const h = offset > 0 ? 0.213 : 0.23
          cylinder(trim, [x + offset, h, z * s], 0.044, 0.056)
          cylinder(steel, [x + offset, h - 0.031, z * s], 0.024, 0.008)
          cylinder(alloy, [x + offset, h - 0.042, z * s], 0.013, 0.018, 'y', 6)
        }
        pipe(steel, 0.026, [
          [x - 0.16, 0.232, 0.32 * s],
          [x, 0.229, 0.62 * s],
          [x + 0.23, 0.213, 0.33 * s],
        ])
        part(
          'Napęd',
          'Półoś · ' + label,
          'Przenosi moment z mechanizmu różnicowego do przedniego koła. Przeguby pozwalają na skręt.',
          'ax',
          [-0.325, 0.05, s * 0.425],
        )
        const from = 0.22,
          to = (golf ? 0.675 : 0.64) * s
        cylinder(steel, [x, 0.311, (from + to) / 2], 0.021, Math.abs(to - from), 'z')
        for (const end of [from + s * 0.05, to - s * 0.04]) {
          cylinder(black, [x, 0.311, end], 0.043, 0.091, 'z')
          for (let i = -2; i <= 2; i++) ring(trim, [x, 0.311, end + i * 0.014], 0.045, 0.006)
        }
      } else if (golf) golfRearLinks(b, x, s, label)
    }
  }
  if (golf) golfRearFrame(b)
  else {
    part(
      'Zawieszenie',
      'Belka tylna i ramiona',
      'Łączy elementy zawieszenia tylnych kół i współpracuje z układem prowadzenia poprzecznego.',
      'su',
      [0.25, -0.49, 0],
    )
    box(steel, [rear, 0.295, 0], [0.088, 0.086, 1.26], 0.016)
    box(trim, [rear + 0.042, 0.299, 0], [0.009, 0.046, 1.138])
    for (const s of sides)
      pipe(trim, 0.036, [
        [rear - 0.52, 0.238, s * 0.535],
        [rear, 0.295, s * 0.57],
        [rear, 0.323, s * 0.64],
      ])
    pipe(alloy, 0.021, [
      [rear - 0.07, 0.27, -0.56],
      [rear - 0.07, 0.22, 0.19],
      [rear - 0.07, 0.33, 0.52],
    ])
    for (const s of sides) {
      for (const z of [0.48, 0.563]) {
        box(trim, [rear, 0.265, z * s], [0.141, 0.054, 0.046], 0.018)
        cylinder(steel, [rear, 0.235, z * s], 0.021, 0.012)
        cylinder(alloy, [rear, 0.225, z * s], 0.011, 0.014, 'y', 6)
      }
      cylinder(trim, [rear - 0.52, 0.238, s * 0.535], 0.054, 0.102, 'z')
      cylinder(steel, [rear - 0.52, 0.238, s * 0.535], 0.032, 0.107, 'z', 6)
      box(steel, [rear - 0.316, 0.259, 0.535 * s], [0.388, 0.036, 0.088], 0.012, [0, 0, 0.098])
    }
  }
  part(
    'Zawieszenie',
    'Stabilizator przedni',
    'Drążek skręca się, gdy przednie koła uginają zawieszenie w różnym stopniu. Ogranicza przechył nadwozia.',
    'su#page=11',
    [-0.07, -0.37, 0.17],
  )
  pipe(trim, 0.016, [
    [-1.217, 0.271, -0.562],
    [-0.978, 0.263, -0.449],
    [-0.956, 0.285, -0.294],
    [-0.934, 0.285, 0.294],
    [-0.978, 0.263, 0.449],
    [-1.217, 0.271, 0.562],
  ])
  for (const s of sides) {
    cylinder(steel, [-1.217, 0.341, s * 0.562], 0.01, 0.158)
    for (const y of [0.271, 0.42]) oval(black, [-1.217, y, s * 0.562], [0.022, 0.022, 0.022])
  }
  part(
    'Zawieszenie',
    'Rama pomocnicza',
    'Stanowi podstawę dla mocowań przedniego zawieszenia.',
    'su',
    [-0.53, -0.42, 0],
  )
  box(trim, [-0.982, 0.211, 0], [0.122, 0.078, 0.879], 0.028)
  for (const s of sides) {
    // Pressed flanges connecting the control arm bushings to the crossmember.
    for (const y of [0.173, 0.216]) {
      b.grid(trim, 36, 6, (u, v) => {
        const x = -1.717 + 0.766 * u
        const center = 0.525 - 0.183 * u + 0.03 * Math.sin(3 * u)
        const width = 0.048 + 0.055 * u ** 3 + 0.023 * Math.cos(8 * u) ** 4
        return [x, y - 0.007 * (2 * v - 1) ** 6, s * (center + width * (2 * v - 1))]
      })
    }
    for (let i = 0; i < 7; i++) {
      const x = -1.65 + 0.09 * i
      const z = (0.512 - 0.021 * i) * s
      cylinder(black, [x, 0.167, z], 0.012, 0.006, 'y', 12)
      ring(steel, [x, 0.166, z], 0.012, 0.0016, 'y')
    }
    pipe(trim, 0.043, [
      [-0.97, 0.212, 0.33 * s],
      [-1.156, 0.209, 0.423 * s],
      [-1.53, 0.206, 0.477 * s],
      [-1.71, 0.221, 0.549 * s],
    ])
    for (const [x, z] of [
      [-1.04, 0.36],
      [-1.16, 0.425],
      [-1.525, 0.477],
    ]) {
      cylinder(steel, [x, 0.196, z * s], 0.037, 0.069)
      cylinder(black, [x, 0.161, z * s], 0.025, 0.008)
      cylinder(b.casting, [x, 0.152, z * s], 0.016, 0.012, 'y', 6)
    }
    for (let i = 0; i < 4; i++) cylinder(black, [-0.985, 0.171, s * (0.09 + i * 0.069)], 0.014, 0.005)
  }
  for (const s of sides) box(trim, [-1.17, 0.23, s * 0.337], [0.73, 0.074, 0.071])
  if (golf) golfSteeringRack(b)
  part(
    'Hamulce',
    'Serwo i pompa hamulcowa',
    'Wspomaganie zmniejsza potrzebną siłę nacisku na pedał. Pompa wytwarza ciśnienie w przewodach.',
    'br',
    [-0.11, 0.6, 0.35],
  )
  cylinder(trim, [-0.851, 0.628, 0.393], 0.106, 0.094, 'x')
  cylinder(alloy, [-0.977, 0.628, 0.393], 0.033, 0.169, 'x')
  box(b.pale, [-0.97, 0.691, 0.393], [0.11, 0.06, 0.076])
  cylinder(black, [-0.97, 0.732, 0.393], 0.027, 0.023)
  part(
    'Hamulce',
    'Przewody hamulcowe',
    'Prowadzą płyn pod ciśnieniem od pompy do zacisków. Przebieg pokazano schematycznie.',
    'br',
    [0, -0.29, 0],
  )
  for (const s of sides)
    for (const x of axles)
      pipe(gold, 0.006, [
        [-0.978, 0.628, 0.39],
        [-0.81, 0.32, 0.32],
        [-0.716, 0.196, s * 0.235],
        [x, 0.201, s * 0.44],
        [x + 0.11, 0.311, s * (golf ? 0.75 : 0.713)],
      ])
  oval(steel, [-0.975, 0.629, 0.393], [0.015, 0.042, 0.04])
}

// Draw the raised VW monogram in the mounting plane of the cap or airbag.
export function golfEmblem(b: Builder, at: (u: number, v: number) => Point, radius: number) {
  const letter = (points: [number, number][]) =>
    b.pipe(b.chrome, radius * 0.055, points.map(([u, v]) => at(u * radius, v * radius)), 3 * points.length)
  letter([[-0.41, 0.67], [0, -0.035], [0.41, 0.67]])
  letter([[-0.73, 0.205], [-0.35, -0.635], [0, -0.09], [0.35, -0.635], [0.73, 0.205]])
}

function golfAlloy(b: Builder, [x, y, z]: Point, side: number) {
  const { alloy, black, box, chrome, cylinder, grid, ring, steel } = b
  for (let pair = 0; pair < 5; pair++) {
    for (const branch of sides) {
      const spoke = (u: number, v: number, depth = 0): Point => {
        const t = 2 * v - 1
        const r = 0.056 + 0.14 * u
        const a = pair * 2 * Math.PI / 5 + branch * (0.157 + 0.09 * u) + t * (0.011 + 0.003 * u) / r
        return [
          x + r * Math.cos(a),
          y + r * Math.sin(a),
          z + side * (0.096 - 0.01 * u + 0.009 * Math.sin(Math.PI * u) - 0.005 * t ** 4 - depth),
        ]
      }
      grid(alloy, 14, 8, spoke)
      for (const edge of [0, 1]) grid(steel, 14, 2, (u, h) => spoke(u, edge, 0.016 * h))
      grid(steel, 14, 4, (u, v) => spoke(u, v, 0.016))
    }
  }
  ring(alloy, [x, y, z + side * 0.087], 0.182, 0.005)
  cylinder(alloy, [x, y, z + side * 0.071], 0.076, 0.039, 'z', 40)
  for (let i = 0; i < 5; i++) {
    const a = i * 2 * Math.PI / 5
    const bx = x + 0.054 * Math.sin(a)
    const by = y + 0.054 * Math.cos(a)
    cylinder(black, [bx, by, z + side * 0.091], 0.011, 0.004, 'z', 16)
    cylinder(steel, [bx, by, z + side * 0.094], 0.0065, 0.008, 'z', 6)
  }
  cylinder(black, [x, y, z + side * 0.096], 0.035, 0.01, 'z')
  ring(chrome, [x, y, z + side * 0.102], 0.031, 0.0016)
  golfEmblem(b, (u, v) => [x + u * side, y + v, z + side * 0.104], 0.032)
  box(steel, [x - 0.176, y + 0.032, z + side * 0.082], [0.021, 0.022, 0.007], 0.002)
}

function golfRearLinks(b: Builder, x: number, side: number, label: string) {
  const { part, box, cylinder, pipe, steel, alloy, trim } = b
  const mount = (dx: number, y: number, z: number): Point => [x + dx, y, side * z]
  part(
    'Zawieszenie', 'Wahacze wielowahaczowe · ' + label,
    'Trzy wahacze poprzeczne i jeden wzdłużny prowadzą każde tylne koło niezależnie. Dolny wahacz podpiera sprężynę.',
    'su', [0.3, -0.34, side * 0.34],
  )
  const links: [Point, Point, Point, number][] = [
    [mount(-0.15, 0.259, 0.275), mount(-0.15, 0.247, 0.501), mount(0, 0.265, 0.676), 0.025],
    [mount(0.047, 0.379, 0.32), mount(0.04, 0.41, 0.51), mount(0.008, 0.379, 0.677), 0.017],
    [mount(0.15, 0.27, 0.36), mount(0.13, 0.289, 0.505), mount(0.072, 0.304, 0.686), 0.012],
    [mount(-0.515, 0.272, 0.569), mount(-0.282, 0.283, 0.625), mount(-0.01, 0.32, 0.68), 0.021],
  ]
  for (const [inner, middle, carrier, radius] of links) {
    pipe(steel, radius, [inner, middle, carrier])
    cylinder(trim, inner, radius + 0.01, 0.048, 'x')
    cylinder(alloy, carrier, radius + 0.004, 0.034, 'x', 10)
  }
  cylinder(steel, mount(-0.15, 0.252, 0.496), 0.08, 0.028)
  box(b.casting, mount(0.03, 0.33, 0.678), [0.156, 0.165, 0.063], 0.029)
}

function golfRearFrame(b: Builder) {
  const { part, box, cylinder, pipe, black, trim, steel } = b
  part(
    'Zawieszenie', 'Tylna rama pomocnicza i stabilizator',
    'Rama mocuje wahacze poprzeczne. Stabilizator ogranicza przechył podczas jazdy w zakręcie.',
    'su', [0.32, -0.48, 0],
  )
  for (const x of [golfRear - 0.245, golfRear + 0.096])
    box(steel, [x, 0.305, 0], [0.084, 0.084, 0.892], 0.024)
  for (const side of sides) {
    const z = side * 0.359
    box(trim, [golfRear - 0.073, 0.316, z], [0.471, 0.096, 0.098], 0.031)
    for (const x of [golfRear - 0.286, golfRear + 0.133]) {
      cylinder(black, [x, 0.344, z], 0.065, 0.073)
      cylinder(steel, [x, 0.304, z], 0.023, 0.018, 'y', 6)
    }
    cylinder(steel, [golfRear + 0.016, 0.347, side * 0.596], 0.009, 0.117)
  }
  pipe(trim, 0.013, [
    [golfRear + 0.018, 0.405, -0.596], [golfRear + 0.189, 0.365, -0.455],
    [golfRear + 0.201, 0.352, -0.298], [golfRear + 0.201, 0.352, 0.298],
    [golfRear + 0.189, 0.365, 0.455], [golfRear + 0.018, 0.405, 0.596],
  ])
}

function golfSteeringRack(b: Builder) {
  const { part, box, cylinder, ring, pipe, alloy, black, steel, trim } = b
  part(
    'Zawieszenie', 'Przekładnia kierownicza i drążki',
    'Zębatka przesuwa drążki kierownicze. Silnik elektryczny wspomaga skręcanie przednich kół.',
    'su', [-0.175, -0.32, 0.24],
  )
  cylinder(alloy, [-1.025, 0.344, 0], 0.029, 0.736, 'z')
  cylinder(steel, [-1.01, 0.389, 0.223], 0.044, 0.147, 'z')
  box(trim, [-1.026, 0.399, 0.122], [0.117, 0.075, 0.079], 0.017)
  for (const side of sides) {
    pipe(steel, 0.012, [[-1.026, 0.341, side * 0.363], [-1.043, 0.337, side * 0.51], [-1.14, 0.316, side * 0.653]])
    for (let i = 0; i < 6; i++)
      ring(black, [-1.032, 0.34, side * (0.366 + i * 0.016)], 0.032 - i * 0.002, 0.005)
    cylinder(trim, [-1.14, 0.316, side * 0.653], 0.021, 0.036)
  }
}
