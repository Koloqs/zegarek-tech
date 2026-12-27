import { front, rear, profile, mix, type Point } from './model.ts'

export const belt = (x: number) =>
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
    [-1.85, 0.744],
    [-1.812, 0.766],
    [-1.764, 0.784],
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
export const sideZ = (x: number, y: number) =>
  width(x) +
  0.009 * Math.exp(-(((y - belt(x) + 0.106) / 0.075) ** 2)) -
  0.059 * ((y - 0.59) / 0.38) ** 2 -
  0.011 * Math.max(0, (y - belt(x) + 0.145) / 0.145) ** 2
export const bottom = (x: number) => {
  const d = Math.min(Math.abs(x - front), Math.abs(x - rear))
  return d < 0.358 ? 0.311 + Math.sqrt(0.358 ** 2 - d ** 2) : 0.195
}
export const topZ = (x: number) => sideZ(x, belt(x))
export const roofY = (x: number) =>
  profile(x, [
    [-0.155, 1.356],
    [0.04, 1.397],
    [0.31, 1.424],
    [0.69, 1.431],
    [1.01, 1.428],
    [1.32, 1.398],
    [1.5, 1.378],
    [1.57, 1.362],
  ])
export const roofZ = (x: number) =>
  profile(x, [
    [-0.155, 0.59],
    [0.11, 0.63],
    [0.5, 0.65],
    [1.16, 0.65],
    [1.57, 0.607],
  ])
export const doorTop = (x: number) =>
  profile(x, [
    [-0.799, 0.89],
    [-0.57, 1.07],
    [-0.33, 1.243],
    [-0.17, 1.301],
    [0, 1.347],
    [0.27, 1.379],
    [0.86, 1.387],
    [1.2, 1.34],
    [1.395, 1.297],
    [1.56, 1.26],
  ])
export const sideWindowZ = (x: number, y: number) =>
  mix(topZ(x), roofZ(x), Math.min(1, (y - belt(x)) / (roofY(x) - belt(x)))) +
  0.03 * Math.sin((Math.PI * (y - belt(x))) / (roofY(x) - belt(x)))

export const smooth = (x: number) => {
  const t = Math.max(0, Math.min(x, 1))
  return t * t * (3 - 2 * t)
}
// Section around the two ends of the car. t=0 is the centre line,
// t=1 the join with the fender. Lamp and moulding offsets are measured
// along the outward normal so they follow the body around the corner.
const noseDepth = [
  [0.195, 0.179],
  [0.228, 0.215],
  [0.265, 0.222],
  [0.311, 0.213],
  [0.368, 0.234],
  [0.45, 0.266],
  [0.496, 0.264],
  [0.537, 0.248],
  [0.587, 0.217],
  [0.76, 0.154],
]
const tailDepth = [
  [0.195, 0.094],
  [0.232, 0.124],
  [0.286, 0.133],
  [0.368, 0.172],
  [0.432, 0.175],
  [0.483, 0.151],
  [0.519, 0.107],
  [0.563, 0.102],
  [0.845, 0.124],
  [0.95, 0.104],
]
export const frontLine = (t: number) =>
  profile(Math.abs(t), [
    [0, 0.646],
    [0.064, 0.65],
    [0.124, 0.689],
    [0.26, 0.714],
    [0.449, 0.717],
    [0.79, 0.766],
    [0.922, 0.768],
    [1, 0.745],
  ])
export const hatchLine = (t: number) => 0.95 + 0.024 * (1 - t * t)
export const wrap = (frontEnd: boolean, t: number, y: number, d = 0): Point => {
  const side = Math.sign(t),
    p = Math.abs(t),
    face = frontEnd ? -1 : 1,
    edge = frontEnd ? -1.85 : 1.91
  const span = frontEnd ? 1.12 : 0.9
  // Match the fender's tangent even where its width changes with height.
  const slope = (x: number) => (sideZ(x - face * 0.0001, y) - sideZ(x, y)) / 0.0001
  if (p > 1) {
    const x = edge - face * (p - 1) * span
    const a = Math.atan(slope(x))
    return [x + face * d * Math.sin(a), y, side * (sideZ(x, y) + d * Math.cos(a))]
  }
  const w = sideZ(edge, y),
    corner = slope(edge) * span
  const depth = profile(y, frontEnd ? noseDepth : tailDepth)
  const x = depth * (1 - 0.18 * p * p - 0.82 * p ** 6) + (span - 5.28 * depth) * p ** 9 * (1 - p)
  const z = w * p + (w - corner) * p ** 7 * (1 - p)
  const angle = Math.atan2(
    depth * (0.36 * p + 4.92 * p ** 5) + (span - 5.28 * depth) * p ** 8 * (10 * p - 9),
    w + (w - corner) * p ** 6 * (7 - 8 * p),
  )
  return [edge + face * (x + d * Math.cos(angle)), y, side * (z + d * Math.sin(angle))]
}
export const hoodSplit = 0.889
export function bonnet(u: number, t: number): Point {
  const p = Math.abs(t)
  const [x0, y0, z0] = wrap(true, t, frontLine(t))
  const edgeX = mix(-1.85, -0.793, u)
  // Fade the centre indentation into the bonnet above the catch.
  const roll = p ** 18
  const edgeY = belt(edgeX)
  const endY = belt(-0.793) + 0.028 + 0.017 * (1 - t * t)
  const rise = 1 - (1 - u) ** 1.52
  const bulge = 0.018 * Math.sin(Math.PI * u) * (1 - p * p)
  const rib = 0.004 * Math.exp(-(((p - 0.736) / 0.066) ** 2)) * Math.sin(u * Math.PI)
  const brow = mix(y0, 0.742 + 0.028 * p * p, 1 - (1 - u) ** 13)
  const lift = 0.016 * (1 - (1 - u) ** 14) * (1 - u)
  const outer = mix(mix(frontLine(1), 0.77, 1 - (1 - u) ** 13), belt(-0.793) + 0.028, rise) + lift
  const y = mix(brow, endY, rise) + bulge + rib * (1 - roll) + lift + roll * (edgeY - outer)
  const x = mix(x0, -0.793 - 0.069 * (1 - t * t), u) - 0.041 * (1 - u) ** 2 * (1 - (1 - u) ** 16) * (1 - roll)
  const z = topZ(edgeX) * t + (z0 - topZ(-1.85) * t) * (1 - u) ** 4
  return [x, y, z]
}
