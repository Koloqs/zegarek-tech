import * as T from 'three'
import { builder, type Builder, type Part, type Point } from './model.ts'
import { bodywork } from './body.ts'
import { chassis } from './chassis.ts'
import { engine } from './engine.ts'
import { cabin } from './cabin.ts'
import { golfInterior, fitGolfParts } from './golfInterior.ts'
import { c3Interior, fitMechanicalParts } from './c3Interior.ts'

const panels: Record<string, [string, string, Point, Part['hinge']?]> = {
  frontFenders: [
    'Błotniki przednie',
    'Otaczają przednie nadkola i łączą się z pasem przednim.',
    [-0.5, 0.35, 0],
  ],
  rearQuarterPanels: ['Błotniki tylne', 'Tworzą boki nadwozia za tylnymi drzwiami.', [0.46, 0.4, 0]],
  sillsAndFrames: [
    'Progi i ramy drzwi',
    'Usztywniają otwory drzwiowe i łączą słupki nadwozia.',
    [0, -0.46, 0],
  ],
  wheelhouses: ['Nadkola', 'Osłaniają komorę silnika i bagażnik od strony kół.', [0, -0.28, 0]],
  roof: ['Dach', 'Łukowate poszycie rozciąga się od szyby przedniej do zawiasów klapy.', [0, 1.24, 0]],
  pillarsAndQuarterGlass: [
    'Słupki i szybki boczne',
    'Słupki przenoszą obciążenia między dachem a progami.',
    [0, 0.78, 0],
  ],
  windshield: [
    'Szyba przednia',
    'Wklejana szyba osłania kabinę i usztywnia otwór między słupkami.',
    [-0.58, 0.78, 0],
  ],
  headlights: [
    'Reflektory przednie',
    'Odbłyśniki kształtują wiązkę światła za wspólnym kloszem.',
    [-1.04, 0.4, 0],
  ],
  frontBumper: [
    'Zderzak przedni i atrapa',
    'Wloty przepuszczają powietrze w stronę chłodnicy.',
    [-0.97, -0.13, 0],
  ],
  rearBumper: ['Zderzak tylny', 'Osłania tylną belkę i dolną część nadwozia.', [1.04, -0.18, 0]],
  taillights: ['Lampy tylne', 'Pionowe zespoły świetlne flankują otwór bagażnika.', [0.95, 0.32, 0]],
  hood: [
    'Maska',
    'Zamyka komorę silnika i unosi się na zawiasach przy podszybiu.',
    [-0.36, 1, 0],
    { joint: 'Maska', axis: 'z', angle: -1.06 },
  ],
  hatch: [
    'Klapa bagażnika',
    'Unosi się razem z tylną szybą.',
    [0.85, 0.6, 0],
    { joint: 'Bagażnik', axis: 'z', angle: 1.57 },
  ],
}
for (const axle of ['F', 'R'])
  for (const side of ['L', 'R']) {
    const sign = side === 'L' ? 1 : -1
    panels['door' + axle + side] = [
      'Drzwi ' + (axle === 'F' ? 'przednie' : 'tylne') + (sign > 0 ? ' lewe' : ' prawe'),
      'Skrzydło drzwi z przeszkleniem i zewnętrzną listwą ochronną.',
      [axle === 'F' ? -0.15 : 0.15, 0, sign * 1.08],
      { joint: 'Drzwi', axis: 'y', angle: -sign * 1.08 },
    ]
  }

// Bake Blender's nested transforms into each rigid panel, retaining its hinge.
// The viewer expects one group of direct mesh children per selectable part.
function shellParts(b: Builder, shell: T.Group) {
  const golf = shell.userData.vehicle === 'golf'
  const model = golf ? 'Golf V' : 'C3'
  shell.updateMatrixWorld(true)
  for (const key of Object.keys(panels).filter((key) => panels[key][3]))
    if (!shell.children.some((node) => node.name === key)) throw new Error(model + ': brak panelu ' + key)
  for (const node of shell.children) {
    const pivot = node.getWorldPosition(new T.Vector3()).toArray()
    const [name, description, shift, hinge] = panels[node.name] ?? [
      node.name.replaceAll('_', ' '),
      'Element nadwozia modelu ' + model + '.',
      [0, 0.52, 0],
    ]
    const info = golf && node.name === 'taillights'
      ? 'Zewnętrzne sekcje lamp pozostają na błotnikach. Wewnętrzne unoszą się razem z klapą.'
      : description
    b.part('Nadwozie', name, info, golf ? 'golf' : 'bt', shift, pivot, hinge)
    node.traverse((obj) => {
      if (!(obj instanceof T.Mesh)) return
      const geometry = obj.geometry.clone().applyMatrix4(obj.matrixWorld)
      for (const key of Object.keys(geometry.attributes))
        if (!['position', 'normal', 'uv'].includes(key)) geometry.deleteAttribute(key)
      if (!geometry.attributes.normal) geometry.computeVertexNormals()
      const m = obj.material
      if (!(m instanceof T.MeshStandardMaterial)) throw new Error(model + ': materiał ' + obj.name)
      if (m.transparent) m.depthWrite = false
      b.mesh(geometry, m)
    })
  }
}

export function assemble(shell?: T.Group, refresh?: () => void) {
  const b = builder(refresh)
  for (const [name, value] of Object.entries(b)) if (value instanceof T.Material) value.name = name
  if (!shell) {
    bodywork(b)
    chassis(b)
    engine(b)
    cabin(b)
    return b.finish()
  }
  const golf = shell.userData.vehicle === 'golf'
  b.body.color.set(golf ? '#132044' : '#1264ae')
  if (golf) golfInterior(b)
  else c3Interior(b)
  shellParts(b, shell)
  const result = b.finish()
  const mechanicalCount = result.parts.length - shell.children.length
  const fit = golf ? fitGolfParts : fitMechanicalParts
  fit(result.parts.slice(0, mechanicalCount))
  // Match the Nissan catalog order without changing the order of render batches.
  result.parts.unshift(...result.parts.splice(mechanicalCount))
  return result
}
