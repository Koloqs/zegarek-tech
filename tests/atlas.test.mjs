import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Vector3 } from 'three'
import { builder, systems, front, rear } from '../src/model.ts'
import { bodywork } from '../src/body.ts'
import { chassis } from '../src/chassis.ts'
import { engine } from '../src/engine.ts'
import { cabin } from '../src/cabin.ts'
import { chapter, sourceName, matchQuery } from '../src/sources.ts'
import { cylinderState, crankRadius, rodLength } from '../src/cycle.ts'
import { ratios, wheelSpeed } from '../src/transmission.ts'

test('przy stałych obrotach silnika wyższy bieg zwiększa prędkość obrotową kół', () => {
  assert.equal(ratios.length, 5)
  assert.equal(Math.round(wheelSpeed(2000, 1)), 154)
  assert.equal(Math.round(wheelSpeed(2000, 5)), 816)
  for (let i = 2; i <= 5; i++) assert.ok(wheelSpeed(2000, i) > wheelSpeed(2000, i - 1))
})

// Name plates only need a canvas when rendered in a browser.
const build = builder()
build.badge = () => {}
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
      assert.ok(obj.geometry.attributes.normal.array.every(Number.isFinite), p.name)
    }
  }
})

test('rozstaw osi i wymiary gotowego nadwozia pozostają zbliżone do hatchbacka N16', () => {
  const size = new Box3().setFromObject(root).getSize(new Vector3())
  assert.ok(Math.abs(rear - front - 2.535) < 0.00001)
  assert.ok(Math.abs(size.x - 4.184) < 0.13)
  assert.ok(size.z >= 1.706 && size.z < 2.25)
  assert.ok(size.y > 1.44 && size.y < 1.6)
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
