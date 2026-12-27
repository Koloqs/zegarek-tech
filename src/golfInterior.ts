import { Mesh } from 'three'
import { cabin } from './cabin.ts'
import { chassis } from './chassis.ts'
import { engine } from './engine.ts'
import type { Builder, Part } from './model.ts'

export function golfInterior(b: Builder) {
  const golf: Builder = {
    ...b,
    part: (system, name, description, _source, ...placement) =>
      b.part(system, name, description, 'golf', ...placement),
  }
  chassis(golf, 'golf')
  engine(golf, 'golf')
  cabin(golf, 'golf')
}

const clamp = (n: number) => Math.min(1, Math.max(0, n))

export function fitGolfParts(parts: Part[]) {
  for (const { group, name, system } of parts) {
    if (system === 'Wnętrze') {
      if (name === 'Półka bagażnika') group.scale.x = 0.93
      continue
    }

    const bay = system === 'Silnik' || (system === 'Napęd' && !name.startsWith('Półoś'))
      || name === 'Katalizator trójdrożny i sondy lambda'
    if (bay) {
      // Move the entire powertrain together so the differential meets the front half-shafts.
      for (const obj of group.children) obj.position.x -= 0.037
      continue
    }

    const floor = name === 'Podłoga i przegroda'
    const exhaust = name === 'Rura wydechowa i tłumiki'
    const fuelLine = name === 'Przewody paliwowe'
    if (!floor && !exhaust && !fuelLine) continue
    for (const mesh of group.children) {
      if (!(mesh instanceof Mesh)) continue
      const { geometry } = mesh
      const pos = geometry.getAttribute('position')
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i)
        const y = pos.getY(i)
        const z = pos.getZ(i)
        if (floor) {
          // Leave space behind the wraparound lamps and inside the tailgate opening.
          const sweep = 0.145 * clamp((-x - 1.49) / 0.49) * clamp((Math.abs(z) - 0.25) / 0.39)
          const mount = 0.037 * clamp(1 - Math.abs(x + 1.203) / 0.39) * clamp((y - 0.53) / 0.22)
          const shorten = 0.125 * clamp((x - 1.42) / 0.56)
          const inset = 1 - 0.12 * clamp((x - 1.41) / 0.57)
          pos.setXYZ(i, x + sweep - mount - shorten, y, z * inset)
        } else if (exhaust) {
          const tuck = clamp((x - 1.63) / 0.39)
          const bayOffset = 0.037 * clamp((-x - 0.75) / 0.28)
          const lowerBend = 0.125 * clamp(1 - Math.abs(x - 1.3) / 0.29)
          pos.setXYZ(i, x - 0.13 * tuck - bayOffset, y - lowerBend + 0.034 * tuck, z)
        } else {
          pos.setX(i, x - 0.037 * clamp((-x - 0.85) / 0.5))
        }
      }
      pos.needsUpdate = true
      geometry.computeVertexNormals()
      geometry.computeBoundingBox()
      geometry.computeBoundingSphere()
    }
  }
}
