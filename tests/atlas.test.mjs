import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Raycaster, Triangle, Vector3 } from 'three'
import { builder, systems, front, rear } from '../src/model.ts'
import { bonnet, belt, sideZ, wrap, frontLine, hoodSplit, roofZ } from '../src/shell.ts'
import { bodywork } from '../src/body.ts'
import { chassis } from '../src/chassis.ts'
import { engine } from '../src/engine.ts'
import { cabin, driverEye } from '../src/cabin.ts'
import { chapter, sourceName, matchQuery } from '../src/sources.ts'
import { cylinderState, crankRadius, rodLength } from '../src/cycle.ts'
import { ratios, wheelSpeed } from '../src/transmission.ts'

test('przy stałych obrotach silnika wyższy bieg zwiększa prędkość obrotową kół', () => {
  assert.equal(ratios.length, 5)
  assert.equal(Math.round(wheelSpeed(2000, 1)), 154)
  assert.equal(Math.round(wheelSpeed(2000, 5)), 816)
  for (let i = 2; i <= 5; i++) assert.ok(wheelSpeed(2000, i) > wheelSpeed(2000, i - 1))
})

const build = builder()
for (const assemble of [bodywork, chassis, engine, cabin]) assemble(build)
const { parts, root } = build.finish()

test('każda część ma własny identyfikator, opis, źródło, układ i geometrię', () => {
  assert.equal(new Set(parts.map((p) => p.name)).size, parts.length)
  assert.deepEqual(new Set(parts.map((p) => p.system)), new Set(systems))
  for (const p of parts) {
    assert.ok(p.description.length > 24, p.name)
    assert.ok(sourceName(p.source), p.name)
    assert.match(chapter(p.source), /\.pdf(#page=\d+)?$/)
    assert.ok(p.group.children.length > 0, p.name)
    assert.equal(p.group.name, p.name)
    assert.ok(p.shift.length() > 0)
    for (const obj of p.group.children) {
      assert.ok(obj.geometry.attributes.position.array.every(Number.isFinite), p.name)
      const normals = obj.geometry.attributes.normal
      const n = new Vector3()
      for (let i = 0; i < normals.count; i++) {
        if (!(Math.abs(1 - n.fromBufferAttribute(normals, i).lengthSq()) < 0.0001))
          assert.fail(p.name + ' — nieprawidłowa normalna wierzchołka ' + i)
      }
    }
  }
})

test('rozstaw osi i wymiary gotowego nadwozia pozostają zbliżone do hatchbacka N16', () => {
  const size = new Box3().setFromObject(root).getSize(new Vector3())
  assert.ok(Math.abs(rear - front - 2.535) < 0.00001)
  assert.ok(Math.abs(size.x - 4.184) < 0.13)
  assert.ok(size.z >= 1.706 && size.z < 2.25)
  // Overall scene bounds include the flexible mast above the painted roof.
  const roof = root
    .getObjectByName('Dach i słupki')
    .children.find((mesh) => mesh.material.color.equals(build.body.color))
  const height = new Box3().setFromObject(roof).max.y - new Box3().setFromObject(root).min.y
  assert.ok(height > 1.44 && height < 1.5)
  assert.ok(size.y - height > 0.1 && size.y - height < 0.25)
})

test('rozstaw kół hatchbacka odpowiada GI-43, a położenie osprzętu EC-499', () => {
  const center = (name) =>
    new Box3().setFromObject(parts.find((p) => p.name === name).group).getCenter(new Vector3())
  for (const [axle, width] of [
    ['przód', 1.47],
    ['tył', 1.455],
  ]) {
    const left = center('Koło · ' + axle + ' · lewa strona')
    const right = center('Koło · ' + axle + ' · prawa strona')
    // The asymmetric hub cover extends beyond the centre of the tyre.
    assert.ok(Math.abs(left.z - right.z - width) < 0.018)
    assert.ok(Math.abs(left.x - right.x) < 0.001)
  }
  const block = center('Blok silnika')
  const battery = center('Akumulator')
  const primer = center('Ręczna pompka paliwa')
  assert.ok(primer.x > block.x && battery.x < block.x)
  assert.ok(battery.z > 0 && block.z < 0)
  assert.ok(center('Przepływomierz powietrza').z > block.z)
  assert.ok(center('Świece żarowe').x < block.x)
})

function assertClear(partName, envelope) {
  const group = parts.find((p) => p.name === partName).group
  group.updateWorldMatrix(true, true)
  const triangle = new Triangle()
  for (const mesh of group.children) {
    const { index, attributes } = mesh.geometry
    for (let i = 0; i < index.count; i += 3) {
      triangle.setFromAttributeAndIndices(
        attributes.position,
        index.getX(i),
        index.getX(i + 1),
        index.getX(i + 2),
      )
      triangle.a.applyMatrix4(mesh.matrixWorld)
      triangle.b.applyMatrix4(mesh.matrixWorld)
      triangle.c.applyMatrix4(mesh.matrixWorld)
      assert.equal(envelope.intersectsTriangle(triangle), false, 'Kolizja części ' + partName)
    }
  }
}

test('wydech omija zbiornik i jego osłonę w złożonym aucie', () => {
  const tank = parts.find((p) => p.name === 'Zbiornik paliwa').group
  assertClear('Rura wydechowa i tłumiki', new Box3().setFromObject(tank, true))
})

test('tunel w podłodze pozostawia przestrzeń na tłumik środkowy', () => {
  const silencer = new Box3().setFromCenterAndSize(
    new Vector3(0.021, 0.17, 0),
    new Vector3(0.421, 0.13, 0.13),
  )
  assertClear('Podłoga i przegroda', silencer)
})

test('ruchome panele otwierają się na zewnątrz i wracają do położenia wyjściowego', () => {
  const hinged = parts.filter((p) => p.hinge)
  assert.equal(hinged.length, 6)
  assert.equal(hinged.filter((p) => p.hinge.joint === 'Drzwi').length, 4)
  for (const { group, hinge } of hinged) {
    const original = new Box3().setFromObject(group)
    group.rotation[hinge.axis] = hinge.angle
    const open = new Box3().setFromObject(group)
    if (hinge.joint === 'Drzwi') {
      const side = group.name.endsWith('lewe') ? 'max' : 'min'
      assert.ok(Math.abs(open[side].z) > 1.38)
    } else assert.ok(open.max.y > original.max.y + 0.32)
    group.rotation[hinge.axis] = 0
    assert.deepEqual(new Box3().setFromObject(group), original)
  }
})

test('hamulec znajduje także elementy układu hamulcowego', () => {
  assert.ok(matchQuery('Bęben hamulcowy · tył Hamulce', 'hamulec tyl'))
  assert.ok(!matchQuery('Chłodnica Silnik', 'hamulec'))
})

test('wyszukiwanie pomija wielkość liter, polskie znaki i kolejność słów', () => {
  assert.equal(matchQuery('Wał korbowy', 'korbowy WAL'), true)
  assert.equal(matchQuery('Turbosprężarka', ' sprezarka '), true)
  assert.equal(matchQuery('Zacisk i klocki · przód · lewa strona', 'lewa tyl'), false)
})

test('obrót wału zachowuje długość korbowodu, skok 94 mm i kolejność 1–3–4–2', () => {
  for (let angle = 0; angle < 720; angle += 5) {
    const states = [0, 1, 2, 3].map((i) => cylinderState(angle, i))
    assert.equal(new Set(states.map((s) => s.stage)).size, 4)
    for (const { x, y, height } of states) {
      assert.ok(Math.abs(Math.hypot(x, height - y) - rodLength) < 1e-8)
      assert.ok(Math.abs(Math.hypot(x, y) - crankRadius) < 1e-8)
    }
    assert.ok(Math.abs(states[0].height - states[3].height) < 1e-8)
  }
  assert.equal(cylinderState(0, 0).height - cylinderState(180, 0).height, 94)
  assert.deepEqual(
    [360, 540, 720, 900].map((a) => [0, 1, 2, 3].find((i) => cylinderState(a, i).stage === 2) + 1),
    [1, 3, 4, 2],
  )
})

test('górne płaty błotników dochodzą do boku oraz przedniego pasa bez szczeliny', () => {
  for (const sign of [-1, 1])
    for (let i = 0; i <= 100; i++) {
      const u = i / 100
      const [x, y, z] = bonnet(u, sign)
      assert.ok(Math.abs(y - belt(x)) < 1e-7)
      assert.ok(Math.abs(z - sign * sideZ(x, y)) < 1e-7)
      const rim = new Vector3(...bonnet(0, sign * u))
      const panel = new Vector3(...wrap(true, sign * u, frontLine(u)))
      assert.ok(rim.distanceTo(panel) < 1e-7)
    }
})

test('obrys obu zderzaków i przesunięcie listew są ciągłe na przejściu w błotnik', () => {
  for (const sign of [-1, 1])
    for (const nose of [false, true])
      for (const offset of [0, 0.02]) {
        for (let y = 0.21; y <= 0.74; y += 0.01) {
          const edge = new Vector3(...wrap(nose, sign, y, offset))
          const outside = new Vector3(...wrap(nose, sign * 1.000001, y, offset))
          assert.ok(edge.distanceTo(outside) < 0.0001)
          if (!offset) assert.ok(Math.abs(edge.z - sign * sideZ(edge.x, y)) < 1e-7)
        }
      }
})

test('łączenia maski i listwy dachu są ciągłe, bez nakładającego się lakieru', () => {
  root.updateMatrixWorld(true)
  const ray = new Raycaster()
  ray.ray.direction.set(0, -1, 0)
  function checkStrip(panels, x, z, offset) {
    // Trace the actual tessellated mesh. White paint too close behind a dark
    // inset can win the depth test from a distance and break a continuous line.
    for (const step of [0, -offset, offset]) {
      ray.ray.origin.set(x, 2, z + step)
      const hits = ray.intersectObjects(panels)
      const material = hits[0]?.object.material
      const position = 'x=' + x + ', z=' + (z + step)
      assert.ok(material, position)
      if (step === 0) assert.ok(material.color.getHSL({}).l < 0.1, position)
      else assert.ok(material.color.equals(build.body.color), position)
      if (step === 0) {
        const paint = hits.find((h) => h.object.material.color.equals(build.body.color))
        if (paint) assert.ok(paint.distance - hits[0].distance > 0.003, position)
      }
    }
  }
  const roof = [root.getObjectByName('Dach i słupki')]
  for (const sign of [-1, 1]) {
    const hood = [
      root.getObjectByName('Maska'),
      root.getObjectByName('Błotnik przedni ' + (sign > 0 ? 'lewy' : 'prawy')),
    ]
    for (let i = 1; i < 21; i++) {
      const t = i / 21
      const [x, , z] = bonnet(t, sign * (hoodSplit + 0.003))
      checkStrip(hood, x, z, 0.009)
      const station = -0.155 + 1.725 * t
      checkStrip(roof, station, sign * 0.932 * roofZ(station), 0.013)
    }
  }
})

test('kierownica nie zasłania cyfr na tarczach widzianych z kamery kabiny', () => {
  root.updateMatrixWorld(true)
  const steering = root.getObjectByName('Kierownica i kolumna')
  const eye = new Vector3(...driverEye)
  const ray = new Raycaster()
  const dials = root
    .getObjectByName('Deska rozdzielcza')
    .children.filter((mesh) => ['tachometer', 'speedometer'].includes(mesh.material.name))
  assert.equal(dials.length, 2)
  for (const dial of dials) {
    const bounds = new Box3().setFromObject(dial, true)
    const center = bounds.getCenter(new Vector3())
    const divisions = dial.material.name === 'tachometer' ? 6 : 11
    for (let i = 0; i <= divisions; i++) {
      const angle = -2.35 + (i * 4.7) / divisions
      const radius = ((bounds.max.y - center.y) * 178) / 256
      const label = new Vector3(
        center.x,
        center.y + radius * Math.cos(angle),
        center.z - radius * Math.sin(angle),
      )
      ray.far = eye.distanceTo(label)
      ray.set(eye, label.sub(eye).normalize())
      assert.equal(ray.intersectObject(steering).length, 0, 'Tarcza ' + dial.material.name + ', pozycja ' + i)
    }
  }
})
