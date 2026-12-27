import { useEffect, useRef, useState } from 'react'
import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { cylinderState, rodLength } from './cycle.ts'

const tones = ['#3c9bde', '#eda938', '#e33e22', '#727786']

function mechanism(canvas: HTMLCanvasElement, sparkIgnition: boolean) {
  const scene = new T.Scene()
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true })
  const camera = new T.PerspectiveCamera(29, 1, 5, 3900)
  const control = new OrbitControls(camera, canvas)
  control.target.set(0, 89, 0)
  control.enablePan = false
  control.minDistance = 340
  control.maxDistance = 2000
  const mat = (color: string) => new T.MeshStandardMaterial({ color, roughness: 0.37, metalness: 0.3 })
  const aluminium = mat('#bac3cd'),
    iron = mat('#4b5560'),
    dark = mat('#202733'),
    bronze = mat('#ac7e45'),
    ceramic = mat('#f3eee6')
  const light = new T.DirectionalLight('#fff8e6', 2.45)
  light.position.set(-4, 7, 3)
  scene.add(light, new T.HemisphereLight('#fff', '#b3c2db', 2.05))
  const shaft = new T.Group()
  scene.add(shaft)
  function cylinder(
    parent: T.Object3D,
    material: T.Material,
    r: number,
    length: number,
    x: number,
    y: number,
    z: number,
    axial = false,
  ) {
    const object = new T.Mesh(new T.CylinderGeometry(r, r, length, 32), material)
    object.position.set(x, y, z)
    if (axial) object.rotation.x = Math.PI / 2
    parent.add(object)
    return object
  }
  for (const z of [-244, -120, 0, 120, 244]) cylinder(shaft, iron, 21, 58, 0, 0, z, true)
  const assemblies = Array.from({ length: 4 }, (_, i) => {
    const z = (i - 1.5) * 120,
      sign = i === 0 || i === 3 ? 1 : -1
    const piston = new T.Group()
    piston.position.z = z
    scene.add(piston)
    cylinder(piston, aluminium, 43, 51, 0, 0, 0)
    cylinder(piston, iron, 19, 3, 0, 26, 0)
    cylinder(piston, bronze, 11, 89, 0, 0, 0, true)
    for (const y of [8, 14, 20]) cylinder(piston, dark, 43.5, 2, 0, y, 0)
    for (const s of [-1, 1]) {
      const cheek = new T.Mesh(new T.BoxGeometry(41, 90, 16), iron)
      cheek.position.set(0, sign * 22, z + s * 28)
      shaft.add(cheek)
      cylinder(shaft, aluminium, 21, 18, 0, sign * 47, z + s * 28, true)
      cylinder(shaft, iron, 35, 17, 0, -sign * 13, z + s * 28, true)
    }
    cylinder(shaft, bronze, 13, 51, 0, sign * 47, z, true)
    const rod = cylinder(scene, aluminium, 11, rodLength, 0, 100, z)
    const bearing = cylinder(scene, iron, 22, 32, 0, 0, z, true)
    const gas = cylinder(
      scene,
      new T.MeshBasicMaterial({ transparent: true, opacity: 0.6, depthWrite: false }),
      42,
      1,
      0,
      0,
      z,
    )
    const valves = [-1, 1].map((s) => {
      const group = new T.Group()
      group.position.set(s * 22, 0, z)
      scene.add(group)
      cylinder(group, s > 0 ? bronze : iron, 16, 5, 0, 232, 0)
      cylinder(group, iron, 4, 43, 0, 253, 0)
      return group
    })
    if (sparkIgnition) {
      cylinder(scene, ceramic, 6, 25, 0, 258, z)
      cylinder(scene, iron, 9, 10, 0, 241, z)
      cylinder(scene, aluminium, 2, 6, 0, 233, z)
    } else {
      cylinder(scene, bronze, 7, 37, 0, 252, z)
    }
    return { piston, rod, bearing, gas, valves }
  })
  let angle = 0,
    frame = 0,
    lastTime = 0,
    running = false
  function draw() {
    shaft.rotation.z = (angle * Math.PI) / 180
    assemblies.forEach(({ piston, rod, bearing, gas, valves }, i) => {
      const state = cylinderState(angle, i)
      const { height, x, y, stage, progress, opening } = state
      piston.position.y = height
      bearing.position.set(x, y, piston.position.z)
      rod.position.set(x / 2, (y + height) / 2, piston.position.z)
      rod.rotation.z = Math.asin(x / rodLength)
      gas.scale.y = 231 - height - 26
      gas.position.y = 231 - gas.scale.y / 2
      const color = gas.material as T.MeshBasicMaterial
      color.color.set(tones[stage])
      color.opacity = stage === 2 ? 0.94 - progress * 0.55 : 0.55
      valves[0].position.y = stage === 0 ? -14 * opening : 0
      valves[1].position.y = stage === 3 ? -14 * opening : 0
    })
    renderer.render(scene, camera)
  }
  function tick(now: number) {
    if (!running) return
    angle += ((now - lastTime) * 180) / 4500
    lastTime = now
    draw()
    frame = requestAnimationFrame(tick)
  }
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h) return
    camera.aspect = w / h
    camera.position
      .set(-1, 0.35, 0.47)
      .normalize()
      .multiplyScalar(Math.max(835, 1165 / camera.aspect))
      .add(control.target)
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.7))
    renderer.setSize(w, h, false)
    control.update()
    draw()
  }
  control.addEventListener('change', draw)
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  resize()
  return {
    set(step: number, playing: boolean) {
      cancelAnimationFrame(frame)
      if (!running || playing || Math.floor(angle / 180) % 4 !== step) angle = step * 180 + (playing ? 0 : 95)
      running = playing
      lastTime = performance.now()
      draw()
      if (playing) frame = requestAnimationFrame(tick)
    },
    dispose() {
      running = false
      cancelAnimationFrame(frame)
      observer.disconnect()
      control.dispose()
      scene.traverse((obj) => {
        if (obj instanceof T.Mesh) {
          obj.geometry.dispose()
          obj.material.dispose()
        }
      })
      renderer.dispose()
    },
  }
}

export default function Cycle3D({ step, running, sparkIgnition }: {
  step: number
  running: boolean
  sparkIgnition: boolean
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  const [unavailable, setUnavailable] = useState(false)
  const api = useRef<ReturnType<typeof mechanism> | null>(null)
  useEffect(() => {
    if (!ref.current!.getContext('webgl2', { alpha: true, antialias: true })) {
      setUnavailable(true)
      return
    }
    const current = mechanism(ref.current!, sparkIgnition)
    api.current = current
    return () => current.dispose()
  }, [sparkIgnition])
  useEffect(() => api.current?.set(step, running), [step, running])
  if (unavailable)
    return <p>Do obejrzenia obrotu wału potrzebny jest WebGL 2. Możesz nadal przeglądać opisy suwów.</p>
  return (
    <>
      <canvas className="crank" ref={ref} aria-label="Wał korbowy i cztery tłoki w ruchu" />
      <div className="key">
        {['Dolot', 'Sprężanie', 'Praca', 'Wydech'].map((name, i) => (
          <span key={name}>
            <i style={{ background: tones[i] }} />
            {name}
          </span>
        ))}
      </div>
    </>
  )
}
