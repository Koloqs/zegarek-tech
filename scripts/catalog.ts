// Dev-only contact sheet. Run scripts/catalog.browser.mjs against the Vite dev server.
import * as T from 'three'
import { assemble } from '../src/assembly.ts'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'

export async function renderCatalog() {
  const key = new URLSearchParams(location.search).get('car')
  const shell = key === 'c3' || key === 'golf' ? (await new GLTFLoader().loadAsync('./' + key + '.glb')).scene : undefined
  if (shell) shell.userData.vehicle = key
  const { root, parts, textureReady, atlas } = assemble(shell)
  if (!(await textureReady)) throw new Error('Nie udało się wczytać tekstur do miniatur.')
  const sheet = document.createElement('canvas')
  const w = 168,
    h = 112
  sheet.width = w * 2
  sheet.height = h * 4
  const context = sheet.getContext('2d')!
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true })
  renderer.setSize(w * 2, h * 2)
  renderer.toneMapping = T.NeutralToneMapping
  const scene = new T.Scene()
  const env = new RoomEnvironment()
  const pmrem = new T.PMREMGenerator(renderer)
  const glossy = pmrem.fromScene(env)
  scene.environment = glossy.texture
  scene.environmentIntensity = 1.28
  const light = new T.DirectionalLight('#fff', 1.8)
  light.position.set(-4, 7, 3)
  scene.add(root, light, new T.HemisphereLight('#fff', '#b0bfd0', 0.7))
  root.updateMatrixWorld()
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 40)
  const frame = (index: number, match: RegExp, pos: number[], roll = 0) => {
    const bounds = new T.Box3()
    camera.position.fromArray(pos).normalize().multiplyScalar(15)
    camera.lookAt(0, 0, 0)
    camera.rotateZ(roll)
    camera.updateMatrixWorld()
    for (const p of parts) {
      const visible = match.test(p.name)
      p.group.visible = visible
      if (!visible) continue
      for (const m of p.group.children as T.Mesh[]) {
        const attr = m.geometry.attributes.position
        const matrix = camera.matrixWorldInverse.clone().multiply(m.matrixWorld)
        const v = new T.Vector3()
        for (let i = 0; i < attr.count; i++)
          bounds.expandByPoint(v.fromBufferAttribute(attr, i).applyMatrix4(matrix))
      }
    }
    const center = bounds.getCenter(new T.Vector3()),
      size = bounds.getSize(new T.Vector3())
    const radius = Math.max(size.x / 1.5, size.y) * 0.529
    camera.left = center.x - radius * 1.5
    camera.right = center.x + radius * 1.5
    camera.top = center.y + radius
    camera.bottom = center.y - radius
    camera.updateProjectionMatrix()
    renderer.render(scene, camera)
    context.drawImage(renderer.domElement, (index % 2) * w, Math.floor(index / 2) * h, w, h)
  }
  frame(0, /.*/, key === 'golf' ? [6, 2.8, -8] : [-6, 2.4, 8])
  frame(
    1,
    /Blok silnika|Wał korbowy|Głowica|olejowa|Pokrywa|Wtryskiwacze|Alternator|Pasek alternatora|rozrządu|Turbosprężarka|Kolektor|sprzęgło/i,
    [-7, 4, -5],
  )
  frame(2, /Wałki i koła|Mechanizm różnicowy|Sprzęgło/, [-5, 4, 7], -0.19)
  frame(3, /^(Amortyzator|Sprężyna).*przód.*lewa/, [-6, 1, 8], -0.57)
  frame(4, /^(Tarcza|Zacisk).*przód.*lewa/, [-6, 3, 9], -0.22)
  frame(5, /Błotnik|Maska|Próg|Drzwi|Dach|Zderzak|Klapa|Lampy|Reflektory|Szyba/, [-6, 4, 8])
  frame(6, /Fotel kierowcy|Fotel pasażera/, [-5, 2, 8])
  frame(7, /Katalizator/, [-5, 4, 6], -0.48)
  document.body.replaceChildren(sheet)
  document.body.style.cssText = 'background:transparent;margin:0'
  sheet.style.cssText = 'display:block;width:auto;height:auto;position:static'
  atlas.dispose()
  renderer.dispose()
  glossy.dispose()
  pmrem.dispose()
  env.dispose()
}
