// Angles are measured from the beginning of intake on cylinder 1.
// EM-159 specifies 86 × 94 mm and firing order 1–3–4–2.
// The rod length and valve events are schematic.
const order = [0, 3, 1, 2]
export const crankRadius = 47
export const rodLength = 151
export function cylinderState(degrees: number, cylinder: number) {
  const cycle = (((degrees - order[cylinder] * 180) % 720) + 720) % 720
  const angle = (cycle * Math.PI) / 180
  const x = -crankRadius * Math.sin(angle)
  const y = crankRadius * Math.cos(angle)
  const height = y + Math.sqrt(rodLength ** 2 - x ** 2)
  const stage = Math.floor(cycle / 180)
  return { x, y, height, stage, angle, opening: Math.abs(Math.sin(angle)), progress: (cycle % 180) / 180 }
}
