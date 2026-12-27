import * as T from 'three'
import sector from './wheelCover.json' with { type: 'json' }
import { front, rear, sides, type Builder, type Point } from './model.ts'

export function chassis(b: Builder, c3 = false) {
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
  for (const x of [front, rear]) {
    const leading = x === front
    for (const s of sides) {
      const label = (leading ? 'przód' : 'tył') + (s > 0 ? ' · lewa strona' : ' · prawa strona')
      const z = s * (leading ? 0.735 : 0.7275)
      const outward = (d: number) => z + s * d
      const center: Point = [x, 0.311, z]
      part(
        'Zawieszenie',
        'Koło · ' + label,
        c3 ? 'Opona 175/65 R14 przenosi siły między nawierzchnią a kołem.' : 'Opona przenosi siły między drogą a autem. Dla hatchbacka przyjęto ogumienie 185/65 R15 i poglądowy wzór kołpaka.',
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
      cylinder(alloy, [x, 0.311, outward(0.076)], 0.079, 0.039, 'z')
      if (c3) {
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
          for (const sign of sides) cylinder(steel, [x, 0.311, z + sign * 0.009], 0.135, 0.006, 'z', 64)
          for (let i = 0; i < 32; i++) {
            const a = (i * Math.PI) / 16
            box(trim, [x + 0.103 * Math.sin(a), 0.311 + 0.103 * Math.cos(a), z], [0.004, 0.06, 0.012], 0, [
              0,
              0,
              -a,
            ])
          }
        } else cylinder(steel, center, 0.127, 0.013, 'z', 64)
        const face = leading ? 0.012 : 0.0065
        for (const sign of sides) {
          for (const r of [0.069, 0.071, 0.089, 0.119, 0.123])
            ring(alloy, [x, 0.311, z + face * sign], r, 0.0005)
          for (let i = 0; i < 4; i++) {
            const a = (i * Math.PI) / 2 + 0.785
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
        for (const sign of sides) {
          box(black, [x + 0.098, 0.311, z + sign * gap], [0.041, 0.099, 0.009], 0.004)
          box(steel, [x + 0.101, 0.311, z + sign * (gap + 0.008)], [0.046, 0.111, 0.007], 0.003)
          box(red, [x + 0.118, 0.311 + sign * 0.048, z], [0.061, 0.026, 0.097], 0.011)
          cylinder(alloy, [x + 0.126, 0.311 + sign * 0.049, outward(0.049)], 0.008, 0.007, 'z', 6)
          cylinder(steel, [x + 0.112, 0.311 + sign * 0.05, outward(-0.056)], 0.009, 0.017, 'z')
        }
        box(red, [x + 0.124, 0.311, z], [0.043, 0.123, 0.093], 0.017)
        box(red, [x + 0.105, 0.311, outward(0.037)], [0.051, 0.095, 0.023], 0.011)
        cylinder(steel, [x + 0.106, 0.311, outward(-0.05)], 0.029, 0.049, 'z')
        ring(trim, [x + 0.106, 0.311, outward(-0.073)], 0.025, 0.003)
        cylinder(alloy, [x + 0.107, 0.311, outward(-0.079)], 0.009, 0.016, 'z', 6)
        for (let i = -1; i <= 1; i++)
          box(trim, [x + 0.104, 0.311 + 0.014 * i, outward(0.049)], [0.03, 0.004, 0.002], 0)
      }
      part(
        'Zawieszenie',
        'Piasta · ' + label,
        'Łożysko pozwala obracać kołu względem nieruchomych elementów zawieszenia.',
        'ax',
        [x * 0.08, -0.13, s * 0.26],
      )
      cylinder(steel, [x, 0.311, s * 0.649], 0.074, 0.095, 'z')
      cylinder(black, [x, 0.311, s * 0.64], 0.045, 0.136, 'z')
      part(
        'Zawieszenie',
        'Amortyzator · ' + label,
        'Tłumi kołysanie po najechaniu na nierówność i pomaga utrzymać kontakt koła z drogą.',
        'su',
        [x * 0.27, 0.42, s * 0.29],
      )
      cylinder(trim, [x, 0.445, s * 0.57], 0.034, 0.34)
      cylinder(chrome, [x, 0.649, s * 0.57], 0.016, 0.208)
      for (const h of [0.496, 0.754]) cylinder(steel, [x, h, s * 0.57], 0.088, 0.021)
      part(
        'Zawieszenie',
        'Sprężyna · ' + label,
        'Ugina się pod obciążeniem, magazynuje energię i podpiera nadwozie.',
        'su',
        [x * 0.21, 0.65, s * 0.71],
      )
      pipe(
        gold,
        0.009,
        Array.from({ length: 105 }, (_, i) => [
          x + 0.067 * Math.sin(i * 0.39),
          0.506 + i * 0.0023,
          s * 0.57 + 0.067 * Math.cos(i * 0.39),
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
          to = 0.64 * s
        cylinder(steel, [x, 0.311, (from + to) / 2], 0.021, Math.abs(to - from), 'z')
        for (const end of [from + s * 0.05, to - s * 0.04]) {
          cylinder(black, [x, 0.311, end], 0.043, 0.091, 'z')
          for (let i = -2; i <= 2; i++) ring(trim, [x, 0.311, end + i * 0.014], 0.045, 0.006)
        }
      }
    }
  }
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
    for (const x of [front, rear])
      pipe(gold, 0.006, [
        [-0.978, 0.628, 0.39],
        [-0.81, 0.32, 0.32],
        [-0.716, 0.196, s * 0.235],
        [x, 0.201, s * 0.44],
        [x + 0.11, 0.311, s * 0.713],
      ])
  oval(steel, [-0.975, 0.629, 0.393], [0.015, 0.042, 0.04])
}
