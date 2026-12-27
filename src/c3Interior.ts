import { Mesh } from 'three'
import type { Builder, Part } from './model.ts'
import { chassis } from './chassis.ts'
import { engine } from './engine.ts'
import { cabin } from './cabin.ts'

export function c3Interior(b: Builder) {
  chassis(b, true)
  engine(b, true)
  cabin(b, true)
}

// Map the shared educational cutaway to the C3 wheelbase, shorter overhangs
// and narrower engine compartment. Keep wheel sections circular.
export function fitMechanicalParts(parts: Part[]) {
  for (const { group, name, system } of parts) {
    const wheel = system === 'Zawieszenie' || system === 'Hamulce' || name.startsWith('Półoś')
    if (wheel && name.includes(' · ')) {
      const axle = name.includes('przód') ? -1.213 : 1.247
      const old = axle < 0 ? -1.213 : 1.322
      group.scale.set(0.965, 0.965, axle < 0 ? 0.973 : 0.983)
      for (const obj of group.children) obj.position.x = axle / group.scale.x - old
      continue
    }
    if (name === 'Rura wydechowa i tłumiki' || name === 'Podłoga i przegroda') {
      // The C3 has a much shorter rear overhang. Keep the centre section
      // intact and tuck the silencer under the floor, aft of the rear axle.
      group.scale.set(0.934, 0.965, 0.953)
      for (const mesh of group.children) {
        if (!(mesh instanceof Mesh)) continue
        const geometry = mesh.geometry
        const pos = geometry.getAttribute('position')
        for (let i = 0; i < pos.count; i++) {
          if (name === 'Podłoga i przegroda') {
            // Taper the luggage floor, spare-wheel well and side liners inside
            // the rounded bumper. Leave both rear wheel arches at their axle.
            const x = pos.getX(i)
            if (x > 1.28) {
              const z = pos.getZ(i)
              const end = Math.min(1, (x - 1.28) / 0.62)
              const corner = Math.min(1, Math.abs(z) / 0.72) ** 3
              pos.setXYZ(i, x - end * (0.106 + 0.146 * corner),
                pos.getY(i) + Math.max(0, 0.29 - pos.getY(i)) * end * 0.74,
                z * (1 - 0.115 * end))
              continue
            }
            // Sweep the outer ends of the radiator crossmember behind the
            // C3 lamp housings, leaving the central hood catch in place.
            const outer = Math.max(0, Math.min(1, (Math.abs(pos.getZ(i)) - 0.32) / 0.32))
            const ahead = Math.max(0, -pos.getX(i) - 1.48)
            pos.setX(i, pos.getX(i) + ahead * outer * outer * 0.42)
            continue
          }
          const t = Math.max(0, Math.min(1, (pos.getX(i) - 1.28) / 0.29))
          pos.setXYZ(i, pos.getX(i) - 0.135 * t - 0.057 * Math.max(0, Math.min(1, (pos.getX(i) - 1.97) / 0.08)), pos.getY(i) + 0.073 * t, pos.getZ(i))
        }
        geometry.computeVertexNormals()
      }
      continue
    }
    const bay = system === 'Silnik' || system === 'Napęd' || name === 'Katalizator'
    if (bay) {
      group.scale.set(0.845, 0.93, 0.92)
      for (const obj of group.children) obj.position.x = -0.176
    } else if (system === 'Wnętrze') {
      group.scale.set(name === 'Półka bagażnika' ? 0.86 : 0.94, 1, 0.96)
    } else {
      group.scale.set(0.934, 0.965, 0.953)
    }
  }
}
