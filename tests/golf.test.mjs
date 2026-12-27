import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { Box3, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { assemble } from '../src/assembly.ts'
import { systems } from '../src/model.ts'

test('Golf V ma układ zapłonowy MPI, właściwy rozstaw osi i sześć ruchomych paneli', async () => {
  const file = await readFile(new URL('../public/golf.glb', import.meta.url))
  const { scene } = await new GLTFLoader().parseAsync(
    file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength),
    '',
  )
  scene.userData.vehicle = 'golf'
  const {parts} = assemble(scene)
  const names = new Set(parts.map(p=>p.name))
  assert.equal(names.size, parts.length)
  assert.deepEqual(new Set(parts.map(p=>p.system)),new Set(systems))
  for (const key of ['Świece zapłonowe','Listwa MPI i wtryskiwacze','Cewka i przewody zapłonowe','Lampy tylne','Klapa bagażnika']) assert.ok(names.has(key),key)
  assert.equal(parts.filter(p=>p.hinge).length,6)
  assert.equal(parts.filter(p=>p.hinge?.joint==='Drzwi').length,4)
  const plugs = new Box3().setFromObject(parts.find(p=>p.name==='Świece zapłonowe').group, true)
  const piston = new Box3().setFromObject(parts.find(p=>p.name==='Tłok i korbowód 1').group, true)
  assert.ok(plugs.min.x > piston.min.x && plugs.max.x < piston.max.x, 'Elektrody w obrysie cylindra')
  const hatch = parts.find(p=>p.hinge?.joint==='Bagażnik')
  assert.ok(hatch.pivot.x > 1.35 && hatch.pivot.y > 1.3, 'Zawias przy tylnej krawędzi dachu')
  for (const { group, name, description, hinge, pivot } of parts) {
    assert.doesNotMatch(name + description, /Nissan|Almera|YD22|RS5F50A|N16|HDi|diesel|żarowe|turbo|olej napędowy|samozapłon/i)
    assert.ok(group.children.length > 0, name)
    assert.ok(
      group.children.every((m) => m.isMesh && m.material.isMeshStandardMaterial),
      name,
    )
    const closed = new Box3().setFromObject(group, true)
    assert.ok(Number.isFinite(closed.min.x + closed.max.y + closed.max.z), name)
    if (name.startsWith('Koło ·')) {
      const centre = closed.getCenter(new Vector3())
      assert.ok(Math.abs(centre.x - (name.includes('przód') ? -1.25 : 1.328)) < 0.01)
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
