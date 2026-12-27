import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { Box3, Raycaster, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { assemble } from '../src/assembly.ts'
import { systems } from '../src/model.ts'

test('C3 z Blendera ma komplet układów, sześć zawiasów i własną mechanikę', async () => {
  const file = await readFile(new URL('../public/c3.glb', import.meta.url))
  const { scene } = await new GLTFLoader().parseAsync(
    file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength),
    '',
  )
  const { parts, root } = assemble(scene)
  root.updateMatrixWorld(true)
  // The luggage floor used to be visible through both rear corners.
  const rear = parts.filter(p => ['Podłoga i przegroda','Zderzak tylny','Lampy tylne','Rura wydechowa i tłumiki'].includes(p.name))
  assert.equal(rear.length, 4)
  for (const sign of [-1, 1]) {
    for (const [y,z] of [[0.28,0.6],[0.36,0.63],[0.49,0.7],[0.55,0.72],[0.67,0.68],[0.72,0.72]]) {
      const ray = new Raycaster(new Vector3(3,y,z*sign),new Vector3(-1,0,0))
      const [hit] = ray.intersectObjects(rear.map(p=>p.group),true)
      assert.equal(hit?.object.parent.name, y < 0.6 ? 'Zderzak tylny' : 'Lampy tylne')
    }
  }
  assert.deepEqual(new Set(parts.map((p) => p.system)), new Set(systems))
  const names = new Set(parts.map((p) => p.name))
  assert.equal(names.size, parts.length)
  assert.ok(names.has('Pasek rozrządu'))
  assert.ok(!names.has('Łańcuchy rozrządu'))
  assert.equal(parts.filter((p) => p.hinge).length, 6)
  assert.equal(parts.filter((p) => p.hinge?.joint === 'Drzwi').length, 4)
  // From the engine camera the radiator support used to pierce both lenses.
  const front = parts.filter((p) => ['Reflektory przednie', 'Podłoga i przegroda'].includes(p.name))
  assert.equal(front.length, 2)
  const groups = front.map((p) => p.group)
  groups.forEach((g) => g.updateMatrixWorld(true))
  for (const side of [-1, 1]) {
    const eye = new Vector3(-2.92, 2.46, 0.43 * side)
    const target = new Vector3(-1.775, 0.69, 0.621 * side)
    const hits = new Raycaster(eye, target.sub(eye).normalize()).intersectObjects(groups, true)
    assert.equal(hits[0]?.object.parent.name, 'Reflektory przednie')
  }
  for (const { group, name, description, hinge, pivot } of parts) {
    assert.doesNotMatch(name + description, /Nissan|Almera|YD22|RS5F50A|N16/i)
    assert.ok(group.children.length > 0, name)
    assert.ok(
      group.children.every((m) => m.isMesh && m.material.isMeshStandardMaterial),
      name,
    )
    const closed = new Box3().setFromObject(group, true)
    assert.ok(Number.isFinite(closed.min.x + closed.max.y + closed.max.z), name)
    if (name.startsWith('Koło ·')) {
      const centre = closed.getCenter(new Vector3())
      assert.ok(Math.abs(centre.x - (name.includes('przód') ? -1.213 : 1.247)) < 0.01)
      assert.ok(Math.abs(closed.min.y) < 0.01)
    }
    if (!hinge) continue
    group.rotation[hinge.axis] = hinge.angle
    const open = new Box3().setFromObject(group, true)
    assert.ok(group.position.equals(pivot))
    if (hinge.joint === 'Drzwi') {
      const side = name.endsWith('lewe') ? 1 : -1
      assert.ok(side * open.getCenter(new Vector3()).z > 0.9, name)
    } else assert.ok(open.max.y > closed.max.y + 0.4, name)
    group.rotation[hinge.axis] = 0
    assert.deepEqual(new Box3().setFromObject(group, true), closed)
  }
})
