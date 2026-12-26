import * as T from 'three'
import { paint, sides, type Builder, type Point } from './model.ts'

// Position in metres used by the dashboard camera and sightline test.
export const driverEye: Point = [0.191, 0.902, 0.368]

function instrument(builder: Builder, tach: boolean, z: number) {
  const face = paint('#ffffff', 0.66, 0)
  face.name = tach ? 'tachometer' : 'speedometer'
  builder.mesh(new T.CircleGeometry(0.048, 64), face, [-0.33, 0.841, z], [0, Math.PI / 2, 0])
  if (typeof document === 'undefined') return
  const dial = document.createElement('canvas')
  dial.width = dial.height = 512
  const ctx = dial.getContext('2d')!
  ctx.fillStyle = '#101115'
  ctx.fillRect(0, 0, 512, 512)
  ctx.translate(256, 256)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const divisions = tach ? 6 : 11
  for (let e = 0; e <= divisions * 5; e++) {
    const n = -2.35 + (e * 4.7) / (divisions * 5)
    ctx.fillStyle = tach && e >= 23 ? '#f44b39' : '#faf7eb'
    ctx.save()
    ctx.rotate(n)
    ctx.fillRect(-2, -236, e % 5 ? 3 : 6, e % 5 ? 11 : 22)
    ctx.restore()
    if (e % 5 === 0) {
      ctx.font = 'bold 32px Arial'
      ctx.fillText(String(e * (tach ? 0.2 : 4)), 178 * Math.sin(n), -178 * Math.cos(n))
    }
  }

  ctx.fillStyle = '#eee'
  ctx.font = '23px Arial'
  ctx.fillText(tach ? 'x1000 r/min' : 'km/h', 0, -71)
  ctx.fillStyle = '#ad9f79'
  ctx.fillRect(-78, 103, 156, 39)
  ctx.font = 'bold 30px monospace'
  ctx.fillStyle = '#231f19'
  ctx.fillText(tach ? '0.0' : '000000', 0, 124)
  ctx.rotate(-2.35)
  ctx.fillStyle = '#ff4228'
  ctx.fillRect(-4, -205, 8, 252)
  face.map = new T.CanvasTexture(dial)
  face.map.colorSpace = T.SRGBColorSpace
  face.map.anisotropy = 4
}
export function cabin(b: Builder) {
  const blue = paint('#1278b6'),
    { part, box, oval, cylinder, ring, pipe, body, alloy, chrome, trim, black, steel, fabric, red, pale } = b
  part(
    'Nadwozie',
    'Podłoga i przegroda',
    'Stanowi podstawę kabiny. Przegroda oddziela pasażerów od komory silnika.',
    'bt',
    [0, -0.8, 0],
  )
  // The reinforced floor leaves a tunnel for the exhaust and its heat shield.
  box(b.coating, [0.144, 0.273, 0], [1.84, 0.023, 1.56], 0.01)
  for (const side of sides) box(b.coating, [0.144, 0.238, 0.45 * side], [1.84, 0.061, 0.66], 0.02)
  box(b.coating, [-0.865, 0.331, 0], [0.297, 0.025, 1.12], 0.012, [0, 0, -0.43])
  box(black, [0.144, 0.294, 0], [1.84, 0.023, 1.52])
  box(black, [-0.764, 0.557, 0], [0.046, 0.672, 1.58])
  box(fabric, [1.45, 0.461, 0], [1.05, 0.034, 1.28])
  box(black, [1.518, 0.365, -0.215], [0.83, 0.166, 0.94], 0.032)
  box(black, [1.518, 0.365, 0.577], [0.83, 0.166, 0.216], 0.032)
  for (const t of sides) {
    pipe(trim, 0.016, [
      [1.16, 0.249, t * 0.479],
      [1.42, 0.262, t * 0.571],
      [1.887, 0.266, t * 0.554],
      [1.929, 0.266, t * 0.382],
    ])
    box(b.coating, [1.76, 0.277, t * 0.619], [0.403, 0.041, 0.056], 0.02)
    for (const e of [1.57, 1.77, 1.94]) cylinder(steel, [e, 0.251, t * 0.616], 0.013, 0.014, 'y', 6)
    for (const n of [-0.443, 0.182]) {
      box(b.casting, [n, 0.178, 0.594 * t], [0.55, 0.028, 0.183], 0.014)
      box(b.coating, [n, 0.164, 0.594 * t], [0.467, 0.019, 0.105], 0.009)
      box(b.coating, [n, 0.15, 0.594 * t], [0.389, 0.019, 0.043], 0.009)
      for (const e of [-0.216, 0.216]) cylinder(steel, [n + e, 0.15, 0.594 * t], 0.014, 0.013, 'y', 6)
    }
    box(b.casting, [0.094, 0.182, 0.725 * t], [1.829, 0.028, 0.05], 0.013)
    for (let e = 0; e < 12; e++) cylinder(trim, [-0.739 + e * 0.15, 0.167, 0.722 * t], 0.008, 0.005, 'y', 10)
    for (const e of [-0.59, -0.149, 0.312]) {
      box(steel, [e, 0.153, 0.292 * t], [0.026, 0.016, 0.146])
      cylinder(alloy, [e, 0.142, 0.245 * t], 0.008, 0.009, 'y', 6)
    }
  }

  cylinder(trim, [1.68, 0.255, -0.12], 0.285, 0.117, 'y', 48)
  ring(trim, [1.68, 0.197, -0.12], 0.262, 0.013, 'y')
  for (let t = -2; t <= 2; t++)
    box(b.rubber, [1.68, 0.193, -0.12 + 0.082 * t], [0.376 - 0.026 * t * t, 0.031, 0.032], 0.015)
  cylinder(steel, [1.68, 0.174, -0.12], 0.024, 0.009)
  cylinder(trim, [1.68, 0.168, -0.12], 0.014, 0.011, 'y', 6)
  box(trim, [-1.789, 0.217, 0], [0.223, 0.046, 1.21], 0.022)
  for (const t of sides) {
    box(trim, [-1.348, 0.242, 0.548 * t], [0.77, 0.055, 0.105], 0.023)
    box(b.coating, [-0.077, 0.205, t * 0.302], [1.29, 0.033, 0.232], 0.016)
    box(b.coating, [-0.081, 0.202, t * 0.608], [1.26, 0.026, 0.219], 0.012)
    box(b.casting, [-0.093, 0.184, t * 0.147], [1.28, 0.024, 0.052])
    for (const n of [0.218, 0.292, 0.367, 0.555, 0.646])
      for (const i of [-0.423, 0.179]) box(b.coating, [i, 0.186, n * t], [0.504, 0.023, 0.03], 0.011)
    for (let e = 0; e < 13; e++) {
      const n = -0.76 + e * 0.158
      cylinder(trim, [n, 0.162, t * 0.438], 0.009, 0.006, 'y', 12)
      if (e % 3 === 0) cylinder(steel, [n, 0.156, t * 0.438], 0.009, 0.009, 'y', 6)
      cylinder(steel, [n, 0.179, t * 0.733], 0.007, 0.014, 'y', 8)
    }
    for (const e of [-0.664, -0.146, 0.394]) {
      box(steel, [e, 0.179, t * 0.281], [0.026, 0.026, 0.239])
      cylinder(alloy, [e, 0.163, t * 0.351], 0.009, 0.014, 'y', 6)
      ring(trim, [e, 0.182, t * 0.6], 0.022, 0.004, 'y')
    }
    for (const e of [-1.83, -1.77, -1.71]) {
      box(black, [e, 0.192, t * 0.324], [0.02, 0.009, 0.434])
      cylinder(steel, [e, 0.19, t * 0.574], 0.011, 0.012, 'y', 6)
    }
  }
  const heatShieldY = (x: number, z: number) =>
    0.197 - 0.029 * (z / 0.144) ** 4 + 0.056 * Math.exp(-(((x - 0.02) / 0.337) ** 8)) * (1 - (z / 0.144) ** 2)
  b.grid(alloy, 145, 35, (u, v) => {
    const x = -0.742 + 1.314 * u,
      z = 0.288 * (v - 0.5)
    return [x, heatShieldY(x, z) + 0.002 * Math.sin(160 * u) * Math.sin(38 * v), z]
  })
  for (const e of [-0.724, -0.42, 0.49])
    for (const t of sides) cylinder(steel, [e, 0.171, 0.123 * t], 0.012, 0.017, 'y', 6)
  for (let i = 0; i < 29; i++) {
    const x = -0.696 + i * 0.042
    b.grid(steel, 1, 16, (u, v) => {
      const z = 0.248 * (v - 0.5)
      return [x + 0.006 * u, heatShieldY(x, z) - 0.0025, z]
    })
  }
  box(trim, [-0.812, 0.698, 0], [0.053, 0.206, 1.362], 0.02)
  for (let e = 0; e < 4; e++) {
    box(black, [-1.948, 0.644 + e * 0.009, 0], [0.049, 0.005, 1.172], 0.002)
    box(steel, [-1.949, 0.647 + e * 0.009, 0], [0.042, 0.002, 1.163], 0)
  }
  for (const t of sides) {
    box(b.casting, [-1.308, 0.662, 0.656 * t], [0.742, 0.066, 0.141], 0.029)
    box(body, [-1.304, 0.691, 0.699 * t], [0.903, 0.062, 0.068], 0.027)
    pipe(trim, 0.012, [
      [-0.876, 0.72, 0.692 * t],
      [-1.1, 0.728, 0.723 * t],
      [-1.467, 0.712, 0.716 * t],
      [-1.801, 0.685, 0.629 * t],
    ])
    for (const e of [-0.954, -1.45, -1.589]) {
      cylinder(steel, [e, 0.725, 0.689 * t], 0.011, 0.009, 'y', 6)
      ring(black, [e, 0.723, 0.689 * t], 0.012, 0.002, 'y')
    }
    for (const [e, n] of [
      [0.109, 0.779],
      [0.06, 0.786],
      [0.032, 0.8],
    ])
      ring(e > 0.08 ? body : trim, [-1.203, n, t * 0.612], e, 0.006, 'y')
    ring(steel, [-1.203, 0.783, t * 0.612], 0.112, 0.003, 'y')
    ring(steel, [-1.203, 0.796, t * 0.612], 0.036, 0.004, 'y')
  }

  box(body, [-1.855, 0.707, 0], [0.123, 0.042, 1.369], 0.018)
  for (const side of sides) {
    for (const z of [0.061, 0.239, 0.54, 0.646]) {
      cylinder(trim, [-1.867, 0.728, side * z], 0.008, 0.003)
    }
    for (const x of [-1.874, -1.838]) cylinder(alloy, [x, 0.747, side * 0.064], 0.006, 0.005, 'y', 6)
    box(black, [-1.783, 0.723, 0.619 * side], [0.052, 0.053, 0.069], 0.012)
    cylinder(steel, [-1.783, 0.751, 0.619 * side], 0.012, 0.01, 'y', 6)
  }
  box(trim, [-1.77, 0.732, 0], [0.044, 0.032, 1.371])
  box(black, [-1.952, 0.455, 0], [0.032, 0.476, 0.909])
  box(steel, [-1.856, 0.735, 0], [0.073, 0.022, 0.159])
  box(black, [-1.855, 0.748, 0], [0.045, 0.009, 0.102])
  for (let e = 0; e < 9; e++) cylinder(steel, [-1.854, 0.735, -0.6 + e * 0.15], 0.011, 0.012, 'y', 6)
  for (let e = 0; e < 6; e++) box(steel, [-0.09, 0.205, -0.646 + e * 0.107], [1.238, 0.022, 0.046])
  for (const t of sides) {
    box(steel, [-0.22, 0.211, t * 0.495], [0.114, 0.042, 0.562])
    box(trim, [-1.74, 0.493, t * 0.561], [0.277, 0.372, 0.176], 0.038)
    box(body, [-1.261, 0.539, t * 0.696], [0.897, 0.283, 0.119], 0.051)
    cylinder(body, [-1.203, 0.741, t * 0.612], 0.123, 0.078)
    ring(black, [-1.203, 0.783, t * 0.612], 0.073, 0.008, 'y')
    cylinder(trim, [-1.203, 0.787, t * 0.612], 0.052, 0.024)
    cylinder(steel, [-1.203, 0.803, t * 0.612], 0.019, 0.008, 'y', 6)
    for (let e = 0; e < 3; e++) {
      const n = e * 2.094
      cylinder(
        alloy,
        [-1.203 + 0.091 * Math.sin(n), 0.789, t * 0.612 + 0.091 * Math.cos(n)],
        0.011,
        0.017,
        'y',
        6,
      )
    }
    box(b.casting, [0.114, 0.193, t * 0.438], [2.43, 0.058, 0.081])
    for (const e of [-1.213, 1.322]) box(trim, [e, 0.525, t * 0.502], [0.624, 0.361, 0.057], 0.025)
    box(black, [1.609, 0.651, t * 0.708], [0.62, 0.451, 0.091], 0.042)
    box(trim, [-0.806, 0.563, t * 0.762], [0.098, 0.617, 0.062])
  }

  part(
    'Wnętrze',
    'Deska rozdzielcza',
    'Mieści zestaw wskaźników, nawiewy i elementy sterowania. Przyjęto kierownicę po lewej.',
    'bt#page=29',
    [-0.25, 0.56, 0],
  )
  box(trim, [-0.568, 0.748, 0], [0.412, 0.249, 1.526], 0.093)
  box(trim, [-0.495, 0.663, 0], [0.265, 0.24, 1.49], 0.06)
  box(black, [-0.39, 0.836, 0.383], [0.092, 0.171, 0.355], 0.045)
  b.grid(trim, 48, 18, (e, t) => {
    const n = (e - 0.5) * Math.PI
    return [-0.593 + 0.277 * t, 0.795 + Math.cos(n) * (0.137 + 0.025 * t), 0.383 + 0.203 * Math.sin(n)]
  })
  // A continuous rolled edge avoids visible joints between short tubes.
  pipe(
    trim,
    0.009,
    Array.from({ length: 43 }, (_, i): Point => {
      const a = (i / 42 - 0.5) * Math.PI
      return [-0.316, 0.795 + 0.16 * Math.cos(a), 0.383 + 0.203 * Math.sin(a)]
    }),
    80,
  )
  for (const t of sides) {
    const n = 0.387 + t * 0.055
    cylinder(black, [-0.349, 0.841, n], 0.053, 0.032, 'x', 56)
    ring(steel, [-0.33, 0.841, n], 0.05, 0.002, 'x')
    instrument(b, t > 0, n)
    cylinder(trim, [-0.326, 0.841, n], 0.009, 0.01, 'x')
    for (const e of [0.68, 0.073]) {
      box(black, [-0.361, 0.775, t * e], [0.037, 0.077, 0.111])
    }
  }
  for (const e of sides) {
    for (let t = 0; t < 5; t++) box(black, [-0.56 + 0.014 * t, 0.872, 0.644 * e], [0.008, 0.004, 0.098])
  }

  // The centre fascia rises into the padded dash in a broad, rolled shoulder.
  b.grid(trim, 36, 24, (u, v) => {
    const z = 2 * u - 1
    const a = (v * Math.PI) / 2
    return [
      -0.472 + 0.133 * Math.sin(a) - 0.043 * z ** 6,
      0.779 + 0.096 * Math.cos(a) - 0.018 * z ** 4,
      0.176 * z,
    ]
  })
  for (const side of sides) {
    pipe(
      trim,
      0.012,
      [
        [-0.414, 0.856, side * 0.158],
        [-0.359, 0.807, side * 0.155],
        [-0.34, 0.745, side * 0.15],
        [-0.322, 0.669, side * 0.141],
        [-0.323, 0.57, side * 0.13],
        [-0.367, 0.532, side * 0.105],
      ],
      32,
    )
    for (const offset of [0.073, 0.68]) {
      const z = side * offset
      box(black, [-0.346, 0.775, z], [0.009, 0.072, 0.107], 0.004)
      for (let i = 0; i < 4; i++)
        box(trim, [-0.338, 0.751 + i * 0.016, z], [0.011, 0.004, 0.098], 0.002, [0, 0, 0.18])
      box(trim, [-0.331, 0.777, z], [0.011, 0.012, 0.036], 0.004)
      box(steel, [-0.325, 0.778, z], [0.002, 0.003, 0.029], 0.001)
    }
  }
  box(black, [-0.487, 0.869, 0], [0.212, 0.019, 0.283], 0.009)
  box(trim, [-0.487, 0.879, 0], [0.205, 0.013, 0.273], 0.006)
  box(black, [-0.392, 0.886, 0], [0.021, 0.009, 0.057])
  box(trim, [-0.396, 0.735, 0], [0.099, 0.215, 0.302], 0.043)
  box(trim, [-0.371, 0.636, 0], [0.106, 0.24, 0.291], 0.041)
  box(black, [-0.36, 0.63, 0], [0.074, 0.211, 0.277], 0.03)
  box(trim, [-0.322, 0.64, 0], [0.031, 0.18, 0.251], 0.014)
  box(black, [-0.304, 0.681, 0], [0.012, 0.075, 0.219])
  box(trim, [-0.298, 0.706, 0], [0.005, 0.007, 0.143])
  box(black, [-0.314, 0.674, 0], [0.009, 0.043, 0.125])
  box(b.gold, [-0.308, 0.675, 0], [0.003, 0.022, 0.073])
  b.badge('FM 1   105.2', [-0.294, 0.675, 0], [0, 0.018, 0.089], false, '#b3893f', '#302514')
  for (const e of sides) {
    cylinder(black, [-0.294, 0.676, e * 0.083], 0.014, 0.016, 'x')
    for (const t of [0.68, 0.073]) {
      box(trim, [-0.363, 0.775, e * t], [0.029, 0.087, 0.12], 0.012)
      for (const n of sides) box(trim, [-0.34, 0.775, e * t + n * 0.034], [0.002, 0.062, 0.002], 0)
    }
  }

  box(black, [-0.338, 0.78, 0], [0.022, 0.054, 0.034], 0.009)
  box(red, [-0.331, 0.78, 0], [0.022, 0.036, 0.028])
  pipe(pale, 0.0016, [
    [-0.317, 0.771, -0.009],
    [-0.317, 0.788, 0],
    [-0.317, 0.771, 0.009],
    [-0.317, 0.771, -0.009],
  ])
  for (let e = 0; e < 6; e++) box(trim, [-0.295, 0.652, -0.05 + e * 0.02], [0.01, 0.009, 0.016], 0.002)
  for (let e = -1; e <= 1; e++) {
    ring(steel, [-0.287, 0.599, e * 0.075], 0.027, 0.002, 'x')
    box(pale, [-0.284, 0.616, e * 0.075], [0.009, 0.014, 0.003], 0.001)
  }
  for (let e = -1; e <= 1; e++) {
    for (let n = 0; n <= 32; n++) {
      const i = (n - 16) * 0.144,
        a = e === 0 ? (n < 16 ? blue : red) : pale
      if (e === 0 || n % 2 === 0)
        box(
          a,
          [-0.303, 0.599 + 0.035 * Math.cos(i), e * 0.075 - 0.035 * Math.sin(i)],
          [0.002, n % 8 === 0 ? 0.006 : 0.003, e === 0 ? 0.005 : 0.0014],
          0,
          [-i, 0, 0],
        )
    }

    box(trim, [-0.286, 0.599, e * 0.075], [0.012, 0.048, 0.014], 0.006)
    box(pale, [-0.2795, 0.616, e * 0.075], [0.001, 0.009, 0.002], 0)
  }
  for (let t = 0; t < 6; t++)
    b.badge(String(t + 1), [-0.289, 0.652, 0.05 - t * 0.02], [0, 0.006, 0.009], false, '#262628', '#dbd9d4')
  for (const e of sides) {
    ring(steel, [-0.286, 0.676, e * 0.083], 0.014, 0.001, 'x')
    for (let t = 0; t < 3; t++)
      box(trim, [-0.296, 0.657 + 0.017 * t, e * 0.056], [0.007, 0.012, 0.014], 0.002)
  }
  b.badge('NISSAN', [-0.295, 0.706, 0], [0, 0.006, 0.033], false, '#242426', '#bab9bc')
  for (const e of sides) {
    box(black, [-0.688, 0.452, 0.414 * e], [0.095, 0.277, 0.611], 0.044)
    box(black, [-0.32, 0.314, 0.397 * e], [0.703, 0.032, 0.56], 0.016)
    box(trim, [-0.482, 0.489, 0.741 * e], [0.496, 0.36, 0.047], 0.022)
  }
  box(black, [-0.387, 0.617, -0.411], [0.075, 0.163, 0.49], 0.028)
  box(trim, [-0.349, 0.617, -0.411], [0.018, 0.15, 0.473])
  box(black, [-0.34, 0.655, -0.411], [0.008, 0.035, 0.093], 0.004)
  box(trim, [-0.335, 0.661, -0.411], [0.009, 0.019, 0.086], 0.004)
  pipe(trim, 0.012, [
    [-0.304, 1.238, 0],
    [-0.278, 1.272, 0],
    [-0.24, 1.328, 0],
  ])
  box(black, [-0.304, 1.238, 0], [0.043, 0.082, 0.251], 0.016)
  box(steel, [-0.28, 1.238, 0], [0.009, 0.069, 0.235], 0.004)
  for (let e = -1; e <= 1; e++) cylinder(trim, [-0.303, 0.599, e * 0.075], 0.029, 0.026, 'x')
  part(
    'Wnętrze',
    'Kierownica i kolumna',
    'Przekazują obrót kierownicy do przekładni kierowniczej.',
    'bt',
    [-0.09, 0.8, 0.482],
  )
  const columnTilt = 0.39
  function wheel(e: number, t: number, n: number): Point {
    return [
      -0.188 + e * Math.cos(columnTilt) - t * Math.sin(columnTilt),
      0.759 + e * Math.sin(columnTilt) + t * Math.cos(columnTilt),
      0.387 + n,
    ]
  }

  ring(b.leather, wheel(0, 0, 0), 0.17, 0.0175, 'x').rotation.set(0, Math.PI / 2, columnTilt, 'ZYX')
  pipe(black, 0.037, [[-0.484, 0.609, 0.387], wheel(-0.027, 0, 0)])
  for (const t of sides) {
    box(b.leather, wheel(-0.003, 0.002, 0.112 * t), [0.043, 0.051, 0.107], 0.019, [0, 0, columnTilt])
    // Flared spokes blend into the rim, following the steering column tilt.
    b.grid(b.leather, 28, 16, (u, v) => {
      const a = 2 * Math.PI * v
      const spread = 0.022 + 0.014 * (2 * u - 1) ** 2
      const offset = spread * Math.sin(a)
      return wheel(
        (0.017 + 0.011 * (1 - u) ** 2) * Math.cos(a),
        -0.042 - 0.081 * u + 0.64 * offset,
        t * (0.05 + 0.059 * u + 0.77 * offset),
      )
    })
    for (let e = 0; e < 4; e++)
      for (let n = 0; n < 3; n++)
        oval(trim, wheel(0.018, -0.004 + 0.006 * n, t * (0.106 + 0.006 * e)), [0.0016, 0.0016, 0.0016])
    pipe(black, 0.011, [
      [-0.312, 0.692, 0.387],
      [-0.284, 0.738, 0.387 + t * 0.095],
      [-0.263, 0.795, 0.387 + t * 0.18],
    ])
    cylinder(trim, [-0.263, 0.795, 0.387 + t * 0.163], 0.016, 0.075, 'z')
    for (let e = 0; e < 3; e++) ring(black, [-0.263, 0.795, 0.387 + t * (0.148 + 0.021 * e)], 0.016, 0.0017)
    b.badge(
      t > 0 ? '◄  ►' : 'INT',
      [-0.246, 0.797, 0.387 + t * 0.161],
      [0, 0.008, 0.019],
      false,
      '#212122',
      '#e1e1dc',
    )
  }

  b.grid(b.leather, 80, 40, (e, t) => {
    const n = 2 * Math.PI * e,
      r = Math.PI * (t - 0.5),
      i = (e: number) => Math.sign(e) * Math.abs(e) ** 0.64,
      a = i(Math.cos(r)),
      o = a * i(Math.cos(n))
    return wheel(
      0.039 * i(Math.sin(r)),
      0.066 * o,
      0.088 * a * i(Math.sin(n)) * (1 + 0.095 * o - 0.15 * Math.exp(-((o + 0.39) ** 2) / 0.065)),
    )
  })
  ring(chrome, wheel(0.04, 0.006, 0), 0.023, 0.0036, 'x').rotation.set(0, Math.PI / 2, columnTilt, 'ZYX')
  box(alloy, wheel(0.043, 0.006, 0), [0.006, 0.019, 0.063], 0.003, [0, 0, columnTilt])
  b.badge('NISSAN', wheel(0.0462, 0.006, 0), [0, 0.013, 0.059], false, '#bab9b7', '#171718').rotation.set(
    0,
    Math.PI / 2,
    columnTilt,
    'ZYX',
  )
  b.badge('SRS AIRBAG', wheel(0.038, -0.039, 0), [0, 0.009, 0.042], false, '#252526', '#636363').rotation.set(
    0,
    Math.PI / 2,
    columnTilt,
    'ZYX',
  )
  part(
    'Wnętrze',
    'Pedały',
    'Od lewej kierowca obsługuje sprzęgło, hamulec i przyspieszenie.',
    'cl#page=8',
    [-0.27, -0.33, 0.77],
  )
  for (let e = 0; e < 3; e++) {
    const t = 0.507 - 0.116 * e
    pipe(steel, 0.009, [
      [-0.656, 0.608, t],
      [-0.632, 0.491, t],
      [-0.559, 0.392, t],
    ])
    box(
      black,
      [-0.554, 0.397, t],
      [0.021, e === 2 ? 0.106 : 0.06, e === 2 ? 0.043 : 0.079],
      0.009,
      [0, 0, 0.375],
    )
    for (let e = 0; e < 3; e++) box(trim, [-0.54 - e * 0.005, 0.384 + e * 0.014, t], [0.005, 0.004, 0.046])
  }

  part(
    'Wnętrze',
    'Konsola i dźwignia biegów',
    'Dźwignia umożliwia wybór przełożenia skrzyni. Obok znajduje się hamulec postojowy.',
    'bt',
    [0.134, 0.413, 0.083],
  )
  box(trim, [0.046, 0.367, 0], [0.891, 0.145, 0.215], 0.048)
  box(trim, [-0.333, 0.475, 0], [0.137, 0.135, 0.237], 0.025)
  box(black, [-0.262, 0.491, -0.024], [0.018, 0.061, 0.136])
  box(trim, [-0.253, 0.465, -0.024], [0.018, 0.01, 0.134])
  cylinder(black, [-0.258, 0.492, 0.073], 0.02, 0.019, 'x')
  ring(steel, [-0.249, 0.492, 0.073], 0.017, 0.0016, 'x')
  cylinder(trim, [-0.245, 0.492, 0.073], 0.014, 0.013, 'x')
  b.badge('12V', [-0.238, 0.492, 0.073], [0, 0.009, 0.017], false, '#232427', '#dbd9d4')
  box(black, [-0.096, 0.441, 0], [0.18, 0.015, 0.155])
  b.grid(b.leather, 56, 28, (e, t) => {
    const n = e * Math.PI * 2,
      r =
        0.019 +
        0.05 * (1 - t) ** 1.42 +
        (1 - t) * (0.008 * Math.cos(7 * n + 2 * t) + 0.005 * Math.sin(14 * t + 2 * n))
    return [-0.096 + r * Math.cos(n), 0.443 + 0.114 * t, r * Math.sin(n)]
  })
  ring(steel, [-0.096, 0.548, 0], 0.02, 0.003, 'y')
  cylinder(black, [-0.096, 0.62, 0], 0.023, 0.006)
  ring(steel, [-0.096, 0.623, 0], 0.022, 0.001, 'y')
  for (const t of sides)
    b.badge(
      t > 0 ? '1  3  5' : '2  4  R',
      [-0.096 - 0.008 * t, 0.624, 0],
      [0, 0.01, 0.033],
      false,
      '#111214',
      '#eeeeee',
      true,
    )
  box(steel, [-0.096, 0.624, 0], [0.001, 0.001, 0.026], 0)
  for (const e of [-0.013, 0, 0.013]) box(steel, [-0.096, 0.624, e], [0.008, 0.001, 0.001], 0)
  cylinder(steel, [-0.096, 0.514, 0], 0.011, 0.124)
  oval(trim, [-0.096, 0.582, 0], [0.036, 0.042, 0.034])
  box(black, [0.15, 0.473, 0.048], [0.244, 0.034, 0.037], 0.014, [0, 0, -0.21])
  for (const t of sides) {
    part(
      'Wnętrze',
      t > 0 ? 'Fotel kierowcy' : 'Fotel pasażera',
      'Podpiera ciało w czasie jazdy. Zagłówek ogranicza ruch głowy do tyłu.',
      'bt#page=58',
      [0.01, 0.44, t * 0.633],
    )
    const o = t * 0.393
    box(trim, [0.065, 0.357, o], [0.47, 0.085, 0.418])
    box(fabric, [0.029, 0.471, o], [0.518, 0.152, 0.467], 0.066)
    box(fabric, [0.29, 0.764, o], [0.144, 0.627, 0.461], 0.066, [0, 0, -0.175])
    for (const t of sides) {
      box(fabric, [0.28, 0.762, o + 0.19 * t], [0.172, 0.575, 0.094], 0.046, [0, 0, -0.175])
      box(fabric, [0.019, 0.493, o + 0.19 * t], [0.496, 0.136, 0.096], 0.046)
      pipe(b.leather, 0.002, [
        [-0.21, 0.504, o + 0.142 * t],
        [-0.17, 0.548, o + 0.142 * t],
        [0.197, 0.548, o + 0.142 * t],
      ])
      cylinder(chrome, [0.345, 1.086, o + 0.077 * t], 0.009, 0.144)
    }
    for (let e = 0; e < 6; e++)
      box(trim, [0.198 + 0.013 * e, 0.648 + e * 0.06, o], [0.009, 0.006, 0.272], 0.002)
    for (const e of sides) {
      const t = o + e * 0.145
      oval(fabric, [0.227, 0.793, t], [0.051, 0.262, 0.062], [0, 0, -0.175])
      pipe(trim, 0.0024, [
        [0.145, 0.599, t],
        [0.176, 0.794, t],
        [0.227, 0.994, t],
      ])
    }
    // The early N16's padded front head restraints have a rounded opening.
    b.grid(fabric, 64, 24, (u, v) => {
      const a = u * Math.PI * 2,
        section = v * Math.PI * 2
      const rounded = (x: number) => Math.sign(x) * Math.abs(x) ** 0.66
      const radial = rounded(Math.cos(section))
      const h = rounded(Math.sin(a)) * (0.069 + 0.036 * radial)
      const width = (0.101 + 0.042 * radial) * (1 - 1.18 * h)
      return [
        0.349 + 0.12 * h + 0.064 * rounded(Math.sin(section)),
        1.176 + h,
        o + width * rounded(Math.cos(a)),
      ]
    })
    oval(fabric, [0.342, 1.116, o], [0.066, 0.044, 0.105])
    oval(trim, [0.276, 1.114, o], [0.004, 0.011, 0.024])
    box(trim, [0.167, 0.486, o - t * 0.253], [0.05, 0.101, 0.031], 0.011, [0, 0, 0.28])
    box(red, [0.153, 0.535, o - t * 0.253], [0.034, 0.009, 0.019], 0.004, [0, 0, 0.28])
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
  for (const e of sides) box(trim, [1.216, 1.102, e * 0.404], [0.157, 0.159, 0.287], 0.056)
  part(
    'Wnętrze',
    'Półka bagażnika',
    'Osłania przewożone przedmioty za oparciem kanapy.',
    'bt',
    [0.739, 0.593, 0],
  )
  box(fabric, [1.583, 0.903, 0], [0.71, 0.033, 1.267], 0.015)
}
