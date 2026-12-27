import { contactLighting } from './contactLighting.ts'
import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { front, rear, type Part, type System } from './model.ts'
import { assemble } from './assembly.ts'
import { driverEye } from './cabin.ts'

export const views = {
  Perspektywa: [-7.74, 2.09, 8.12],
  Przód: [-8, 0.55, 0],
  Bok: [0, 0.58, 8],
  Tył: [8, 0.57, 0],
  'Z góry': [0, 8, 0.01],
  Podwozie: [0, -8, 0.01],
  Kabina: [3, 0.88, -0.2],
  'Komora silnika': [-3.85, 4, 0.045],
}
export type View = keyof typeof views
export type Settings = {
  system: System | null
  selected: string | null
  isolated: boolean
  xray: boolean
  opened: string[]
  spread: number
}
function environment() {
  // Long softboxes reflected in the enamel and glass.
  const data = new Float32Array(512 * 256 * 4)
  for (let y = 0; y < 256; y++)
    for (let x = 0; x < 512; x++) {
      const t = y / 256,
        u = x / 512
      // A soft horizon, large luminous ceiling and narrow kicker lights.
      const band = (centre: number, spread: number) => Math.exp(-(((t - centre) / spread) ** 2))
      const strip = Math.cos(8 * Math.PI * u) ** 16
      const panel = Math.exp(-((Math.sin(4 * Math.PI * (u + 0.031)) / 0.67) ** 8))
      const l =
        0.14 +
        0.25 * band(0.31, 0.126) +
        0.58 * band(0.83, 0.245) +
        1.26 * band(0.651, 0.054) * (0.56 + 0.44 * Math.cos(3 * Math.PI * u) ** 2) +
        panel * (6.2 * band(0.715, 0.026) + 3.8 * band(0.566, 0.014)) +
        strip * (2.45 * band(0.482, 0.069) + 1.16 * band(0.315, 0.045))
      data.set([l, l * 0.994, l * 0.989, 1], (y * 512 + x) * 4)
    }
  const map = new T.DataTexture(data, 512, 256, T.RGBAFormat, T.FloatType)
  map.mapping = T.EquirectangularReflectionMapping
  map.needsUpdate = true
  return map
}
function contact(c3: boolean, golf: boolean) {
  const canvas = document.createElement('canvas')
  // Leave room for the blur kernel. Clipping it at the texture boundary
  // produces a visible straight edge ahead of the front bumper.
  const padding = 64
  const scale = 5.2 / 512
  canvas.width = 512 + 2 * padding
  canvas.height = 256 + 2 * padding
  const ctx = canvas.getContext('2d')!
  // Evaluate the penumbra as a continuous distance field. The wheel
  // contact points are tied to the same metric coordinates as the axles.
  const pixels = ctx.createImageData(canvas.width, canvas.height)
  for (let j = 0; j < canvas.height; j++)
    for (let i = 0; i < canvas.width; i++) {
      const x = (i - canvas.width / 2) * scale,
        z = Math.abs((j - canvas.height / 2) * scale)
      const dx = Math.abs(x) - (c3 ? 1.36 : 1.51),
        dz = z - 0.392
      const radius = Math.hypot(Math.max(dx, 0), Math.max(dz, 0)) + Math.min(Math.max(dx, dz), 0)
      const spread = Math.max(0, radius - 0.071)
      const base = 0.53 * Math.exp(-5.4 * spread ** 2) + 0.39 * Math.exp(-24 * spread ** 2)
      const axle = golf ? (x < 0 ? -1.25 : 1.328) : x < 0 ? front : c3 ? 1.247 : rear
      const contactZ = golf ? 0.765 : c3 ? 0.715 : x < 0 ? 0.735 : 0.7275
      const tire = Math.exp(-((x - axle) ** 2 / 0.033 + (z - contactZ) ** 2 / 0.012))
      const contact = Math.exp(-((x - axle) ** 2 / 0.008 + (z - contactZ) ** 2 / 0.005))
      const offset = (j * canvas.width + i) * 4
      pixels.data[offset] = 8
      pixels.data[offset + 1] = 9
      pixels.data[offset + 2] = 9
      pixels.data[offset + 3] = 255 * (1 - (1 - base) * (1 - 0.9 * tire) * (1 - contact))
    }
  ctx.putImageData(pixels, 0, 0)
  const plane = new T.Mesh(
    new T.PlaneGeometry(canvas.width * scale, canvas.height * scale),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(canvas),
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    }),
  )
  plane.rotation.x = -Math.PI / 2
  plane.position.y = -0.002
  return plane
}

export function viewer(
  canvas: HTMLCanvasElement,
  pick: (name: string | null) => void,
  label: HTMLSpanElement,
  shell?: T.Group,
) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  })
  renderer.toneMapping = T.NeutralToneMapping
  renderer.toneMappingExposure = 1.04
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(26, 1, 0.014, 80)
  const control = new OrbitControls(camera, canvas)
  control.enablePan = true
  control.minDistance = 0.18
  control.maxDistance = 56
  control.zoomSpeed = 0.8
  const env = environment()
  scene.environment = env
  scene.environmentIntensity = 0.83
  const key = new T.DirectionalLight('#fffcfa', 0.93)
  key.position.set(-4, 7, 3)
  const rim = new T.DirectionalLight('#f4f6ff', 0.63)
  rim.position.set(1, 3, -4)
  const inspection = new T.PointLight('#fff8ef', 0, 3, 1.6)
  scene.add(inspection)
  const golf = shell?.userData.vehicle === 'golf'
  const shadow = contact(!!shell && !golf, golf)
  scene.add(key, rim, new T.HemisphereLight('#fff', '#a1a0a0', 0.42), shadow)
  const fill = new T.DirectionalLight('#fff8ee', 0.97)
  fill.position.set(-1, -4, 1)
  scene.add(fill)
  let disposed = false
  const { root, parts, atlas } = assemble(shell, () => {
    if (!disposed) request()
  })
  scene.add(root)
  const contacts = contactLighting(renderer, camera, scene)
  const original = new Map(parts.map((p) => [p, new T.Box3().setFromObject(p.group)]))
  // Measure each panel at the far end of its hinge travel once. A closed
  // hatch fits on a phone even when the raised one crosses the viewport.
  const raised = new Map<Part, T.Box3>()
  for (const p of parts) {
    if (!p.hinge) continue
    const { axis, angle } = p.hinge
    p.group.rotation[axis] = angle
    raised.set(p, new T.Box3().setFromObject(p.group, true))
    p.group.rotation[axis] = 0
    p.group.updateMatrixWorld()
  }
  let settings: Settings = {
    system: null,
    selected: null,
    isolated: false,
    xray: false,
    opened: [],
    spread: 0,
  }
  const ghost = new T.MeshBasicMaterial({
    color: '#394656',
    opacity: 0.065,
    transparent: true,
    depthWrite: false,
    side: T.FrontSide,
  })
  const originals = new Map<T.Mesh, T.MeshStandardMaterial>()
  for (const p of parts)
    for (const obj of p.group.children as T.Mesh[]) {
      originals.set(obj, obj.material as T.MeshStandardMaterial)
    }
  const defaultCenter = new T.Vector3(golf ? 0.24 : -0.105, golf ? 0.716 : 0.643, 0)
  let currentView: View = 'Perspektywa'
  let manualCamera = false
  let navigating = false
  let settleTimer = 0
  const target = defaultCenter.clone(),
    destination = new T.Vector3()
  let moving = false,
    frame = 0,
    last = 0,
    dirty = false
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const raycaster = new T.Raycaster()
  let spinning = false
  function spin(value: boolean) {
    spinning = value
    request()
  }
  function render(now: number) {
    frame = 0
    const factor = reduced ? 1 : 1 - Math.exp(-Math.min((now - last) / 1000, 0.073) * 11)
    const delta = Math.min((now - last) / 1000, 0.065)
    last = now
    let animating = false
    if (dirty) {
      for (const p of parts) {
        if (!p.group.visible) continue
        const move = p.pivot.clone().addScaledVector(p.shift, settings.isolated ? 0 : settings.spread)
        p.group.position.lerp(move, factor)
        if (p.group.position.distanceTo(move) > 0.0005) animating = true
        else p.group.position.copy(move)
        if (p.hinge) {
          const { axis, angle } = p.hinge
          const end = settings.opened.includes(p.name) && !settings.isolated ? angle : 0
          const diff = end - p.group.rotation[axis]
          // Snap the last fraction of a degree too. Even a small residual
          // hinge angle separates the bonnet from the wing when closed.
          if (Math.abs(diff) > 0.0008) {
            animating = true
            p.group.rotation[axis] += diff * factor
          } else p.group.rotation[axis] = end
        }
      }
      dirty = animating
    }
    if (moving) {
      camera.position.lerp(destination, factor)
      control.target.lerp(target, factor)
      moving = camera.position.distanceTo(destination) + target.distanceTo(control.target) > 0.001
      if (!moving) {
        camera.position.copy(destination)
        control.target.copy(target)
      }
      control.update()
    }
    if (spinning && !moving) {
      camera.position
        .sub(control.target)
        .applyAxisAngle(camera.up, delta * 0.32)
        .add(control.target)
      control.update()
    }
    shadow.visible = !settings.system && !settings.isolated && !settings.xray && camera.position.y > 0.01
    shadow.material.opacity = 1 - settings.spread
    const cabinView = currentView === 'Kabina'
    inspection.position.set(cabinView ? -0.02 : -1.6, cabinView ? 1.31 : 1.65, 0.18)
    inspection.intensity = cabinView ? 0.63 : currentView === 'Komora silnika' ? 0.68 : 0
    const underside = currentView === 'Podwozie'
    scene.environmentIntensity = cabinView
      ? 0.57
      : currentView === 'Komora silnika'
        ? 0.69
        : underside
          ? 0.67
          : 0.83
    fill.position.set(-1, -4, underside ? 3.4 : 1)
    fill.intensity = underside ? 2 : cabinView ? 0.12 : 0.49
    // Keep near-field access inside the cabin, but recover depth precision
    // when viewing millimetre-wide panel joints from across the studio.
    const near = T.MathUtils.clamp((camera.position.length() - 5) * 0.1, 0.014, 0.55)
    if (camera.near !== near) {
      camera.near = near
      camera.updateProjectionMatrix()
    }
    contacts.prepare(!settings.xray && !moving && !animating && !spinning && !navigating)
    renderer.render(scene, camera)
    if (animating || moving || spinning) request()
  }
  function request() {
    if (!frame) frame = requestAnimationFrame(render)
  }
  // Fit the projected corners of each part separately. Empty space between
  // assemblies should not keep the camera far from the selected system.
  function detailDistance(direction: T.Vector3, panelsOnly = false) {
    const right = new T.Vector3().crossVectors(camera.up, direction).normalize()
    const up = new T.Vector3().crossVectors(direction, right)
    const corners: T.Vector3[] = []
    const extent = new T.Box3()
    for (const p of parts)
      if (p.group.visible) {
        const open = !settings.isolated && settings.opened.includes(p.name)
        if (panelsOnly && !open) continue
        const offset = p.shift.clone().multiplyScalar(settings.isolated ? 0 : settings.spread)
        const { min, max } = (open && raised.get(p)) || original.get(p)!
        for (const x of [min.x, max.x])
          for (const y of [min.y, max.y])
            for (const z of [min.z, max.z]) {
              const corner = new T.Vector3(x, y, z).add(offset)
              corners.push(corner)
              extent.expandByPoint(corner)
            }
      }
    if (!panelsOnly) extent.getCenter(target)
    const tan = Math.tan(T.MathUtils.degToRad(camera.fov / 2))
    const yLimit = tan * (panelsOnly ? 0.88 : camera.aspect < 1 ? 0.83 : 0.66)
    const xLimit = tan * camera.aspect * (panelsOnly ? 0.94 : 0.82)
    let distance = 0.24
    for (const corner of corners) {
      corner.sub(target)
      const depth = corner.dot(direction)
      distance = Math.max(
        distance,
        depth + Math.abs(corner.dot(right)) / xLimit,
        depth + Math.abs(corner.dot(up)) / yLimit,
      )
    }
    return distance
  }
  function fit(view?: View, immediate = false) {
    manualCamera = !view
    const direction = view ? new T.Vector3(...views[view]) : camera.position.clone().sub(control.target)
    // The Tour reference looks forward along the passenger side from behind.
    if (golf && view === 'Perspektywa') direction.set(5.1, 1.55, -3.48)
    currentView = view ?? 'Perspektywa'
    if (view === 'Kabina') {
      const portrait = camera.aspect < 0.86
      target.set(-0.55, 0.584, portrait ? 0.25 : 0.177)
      destination.set(...driverEye)
      // Maintain enough horizontal coverage for the steering wheel on phones.
      camera.fov = portrait ? Math.min(115, T.MathUtils.radToDeg(2 * Math.atan(0.81 / camera.aspect))) : 77
    } else if (view === 'Komora silnika') {
      target.set(-1.426, 0.68, 0)
      destination
        .copy(target)
        .addScaledVector(
          direction.normalize(),
          Math.max(4.09, (canvas.clientWidth > 700 ? 5.45 : 4.9) / camera.aspect),
        )
      camera.fov = 26
    } else {
      camera.fov = golf && view === 'Perspektywa' && !settings.system && !settings.isolated ? 43 : 26
      const whole = settings.xray || (!settings.isolated && !settings.system)
      if (whole)
        target.copy(
          view && view !== 'Perspektywa'
            ? new T.Vector3(view === 'Bok' && canvas.clientWidth >= 700 ? 0.1 : 0, 0.71, 0)
            : defaultCenter,
        )
      const narrow = camera.aspect < 1
      let radius = Math.max(1.33, (narrow ? 2.16 : 2.49) / camera.aspect) * (1 + 0.53 * settings.spread)
      if (view === 'Bok')
        radius =
          Math.max(1.28, (canvas.clientWidth < 700 ? 2.54 : 2.81) / camera.aspect) *
          (1 + 0.43 * settings.spread)
      if (view === 'Z góry' || view === 'Podwozie')
        radius =
          Math.max(
            1.49,
            (view === 'Podwozie' ? 2.44 : canvas.clientWidth < 700 ? 2.57 : 2.79) / camera.aspect,
          ) *
          (1 + 0.7 * settings.spread)
      if (view === 'Przód' || view === 'Tył')
        radius = Math.max(1.57, 1.83 / camera.aspect) * (1 + 0.65 * settings.spread)
      direction.normalize()
      let distance = whole
        ? radius / Math.sin(T.MathUtils.degToRad(camera.fov / 2))
        : detailDistance(direction)
      if (whole && settings.opened.length) distance = Math.max(distance, detailDistance(direction, true))
      destination.copy(target).addScaledVector(direction, Math.min(54, distance))
    }
    camera.updateProjectionMatrix()
    moving = !immediate
    if (immediate) {
      control.target.copy(target)
      camera.position.copy(destination)
      control.update()
    }
    request()
  }
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h) return
    renderer.setPixelRatio(
      Math.min(2, Math.max(window.devicePixelRatio, Math.min(1.75, Math.sqrt(2300000 / (w * h))))),
    )
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    fit(currentView, true)
  }
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  resize()
  control.addEventListener('change', request)
  control.addEventListener('start', () => {
    clearTimeout(settleTimer)
    navigating = true
    manualCamera = true
    moving = false
  })
  // OrbitControls sends start/end on every wheel tick. Restore the extra
  // depth pass only once after the gesture, including pinch and drag.
  control.addEventListener('end', () => {
    clearTimeout(settleTimer)
    settleTimer = window.setTimeout(() => {
      navigating = false
      request()
    }, 100)
  })
  const start = new T.Vector2()
  function hit(e: PointerEvent) {
    const rect = canvas.getBoundingClientRect()
    raycaster.setFromCamera(
      new T.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        1 - ((e.clientY - rect.top) / rect.height) * 2,
      ),
      camera,
    )
    const result = raycaster.intersectObjects(
      parts.filter((p) => p.group.visible).map((p) => p.group),
      true,
    )
    return result[0]?.object.parent?.name ?? null
  }
  // Raycast only after a short pause. Dragging and multi-touch never show a label.
  let hoverId = 0
  function hideLabel() {
    clearTimeout(hoverId)
    label.hidden = true
  }
  function hover(e: PointerEvent) {
    hideLabel()
    if (e.pointerType !== 'mouse' || e.buttons || spinning || settings.isolated || settings.xray) return
    hoverId = window.setTimeout(() => {
      if (moving || dirty || spinning) return
      const part = hit(e)
      if (!part) return
      label.textContent = part
      label.hidden = false
      const rect = canvas.parentElement!.getBoundingClientRect()
      label.style.left =
        Math.max(
          8,
          Math.min(e.clientX - rect.left - label.offsetWidth / 2, rect.width - label.offsetWidth - 8),
        ) + 'px'
      label.style.top = Math.max(4, e.clientY - rect.top - label.offsetHeight - 15) + 'px'
    }, 260)
  }
  control.addEventListener('change', hideLabel)
  canvas.addEventListener('pointermove', hover)
  canvas.addEventListener('pointerleave', hideLabel)
  function down(e: PointerEvent) {
    hideLabel()
    if (e.isPrimary) start.set(e.clientX, e.clientY)
    else start.set(Infinity, Infinity)
  }
  function up(e: PointerEvent) {
    if (e.button === 0 && e.isPrimary && start.distanceTo(new T.Vector2(e.clientX, e.clientY)) < 5)
      pick(hit(e))
  }
  canvas.addEventListener('pointerdown', down)
  canvas.addEventListener('pointerup', up)
  canvas.addEventListener('webglcontextrestored', request)
  function apply(next: Settings) {
    hideLabel()
    const refit =
      next.system !== settings.system ||
      next.xray !== settings.xray ||
      next.isolated !== settings.isolated ||
      (next.isolated && settings.selected !== next.selected)
    const spread = next.spread !== settings.spread
    const panelsChanged = next.opened !== settings.opened
    settings = next
    for (const p of parts) {
      const active = next.selected === p.name
      p.group.visible = next.xray || (next.isolated ? active : !next.system || p.system === next.system)
      for (const mesh of p.group.children as T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>[]) {
        const material = originals.get(mesh)!
        material.emissive.set(active && !next.isolated ? 0xc64e09 : 0)
        const drawable: T.Mesh = mesh
        drawable.material = next.xray && !active ? ghost : material
      }
    }
    dirty = true
    if (refit) fit('Perspektywa')
    else if (spread)
      fit(currentView === 'Kabina' || currentView === 'Komora silnika' ? 'Perspektywa' : undefined)
    else if (panelsChanged && !manualCamera && !spinning) fit(currentView)
    request()
  }
  function zoom(multiplier: number) {
    manualCamera = true
    moving = false
    camera.position.sub(control.target).multiplyScalar(multiplier).add(control.target)
    control.update()
  }
  function dispose() {
    clearTimeout(settleTimer)
    hideLabel()
    control.removeEventListener('change', hideLabel)
    canvas.removeEventListener('pointermove', hover)
    canvas.removeEventListener('pointerleave', hideLabel)
    observer.disconnect()
    control.dispose()
    canvas.removeEventListener('pointerdown', down)
    canvas.removeEventListener('pointerup', up)
    canvas.removeEventListener('webglcontextrestored', request)
    cancelAnimationFrame(frame)
    for (const [object, material] of originals) object.material = material
    ghost.dispose()
    scene.traverse((obj) => {
      if (obj instanceof T.Mesh) {
        obj.geometry.dispose()
        obj.material.map?.dispose()
        obj.material.dispose()
      }
    })
    disposed = true
    contacts.dispose()
    atlas.dispose()
    env.dispose()
    renderer.dispose()
  }
  function rotate(key: string) {
    manualCamera = true
    moving = false
    const polar = new T.Spherical().setFromVector3(camera.position.clone().sub(control.target))
    polar.theta += key === 'ArrowLeft' ? -0.15 : key === 'ArrowRight' ? 0.15 : 0
    polar.phi += key === 'ArrowUp' ? -0.15 : key === 'ArrowDown' ? 0.15 : 0
    camera.position.setFromSpherical(polar.makeSafe()).add(control.target)
    control.update()
  }
  return {
    parts: parts.map(({ name, description, source, system, hinge }: Part) => ({
      name,
      description,
      source,
      system,
      hinge,
    })),
    apply,
    fit,
    zoom,
    spin,
    rotate,
    dispose,
  }
}
export type Viewer = ReturnType<typeof viewer>
