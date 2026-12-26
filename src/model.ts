import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const systems = [
  'Silnik',
  'Napęd',
  'Zawieszenie',
  'Hamulce',
  'Nadwozie',
  'Wnętrze',
  'Paliwo i wydech',
] as const
export type System = (typeof systems)[number]
export type Joint = 'Maska' | 'Drzwi' | 'Bagażnik'
export type Point = [number, number, number]
type Material = T.MeshStandardMaterial
export type Part = {
  name: string
  system: System
  description: string
  source: string
  group: T.Group
  shift: T.Vector3
  pivot: T.Vector3
  hinge?: { joint: Joint; axis: 'y' | 'z'; angle: number }
}
export const vector = (p: Point) => new T.Vector3(...p)
export const sides = [-1, 1]
export const front = -1.213
export const rear = 1.322
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const profile = (x: number, pairs: number[][]) => {
  for (let i = 1; i < pairs.length; i++) {
    const [a, b] = pairs[i - 1],
      [c, d] = pairs[i]
    if (x <= c) {
      // Hermite interpolation keeps highlights continuous across panel stations.
      const [prevX, prevY] = pairs[i - 2] ?? pairs[i - 1]
      const [nextX, nextY] = pairs[i + 1] ?? pairs[i]
      const t = Math.max(0, (x - a) / (c - a))
      const m = (d - prevY) / (c - prevX)
      const n = (nextY - b) / (nextX - a)
      return mix(b, d, t * t * (3 - 2 * t)) + (c - a) * t * (1 - t) * mix(m, -n, t)
    }
  }
  return pairs.at(-1)![1]
}

export function paint(color: string, roughness = 0.5, metalness = 0.12) {
  return new T.MeshStandardMaterial({ color, roughness, metalness, side: T.DoubleSide })
}
// Intersect reflected rays with the studio's finite lighting panels. Keeping
// them in world space gives the clearcoat parallax as the camera or doors move.
function studioFinish(material: Material, windowPane: boolean) {
  material.customProgramCacheKey = () => (windowPane ? 'glazing' : 'enamel')
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace(
        'void main() {',
        `
      float panel(vec2 p, vec2 center, vec2 size) {
        // Penumbra follows the light size and stays soft when zoomed.
        vec2 d = abs((p-center)/size);
        vec2 mask = 1.0-smoothstep(vec2(0.34),vec2(0.81),d);
        return mask.x*mask.y;
      }
      void main() {
    `,
      )
      .replace(
        '#include <opaque_fragment>',
        `
      vec3 eye = normalize(vViewPosition);
      vec3 ray = transformDirectionByInverseViewMatrix(reflect(-eye, normal), viewMatrix);
      vec3 point = cameraPosition - mat3(transpose(viewMatrix)) * vViewPosition;
      vec2 roof = point.xz + ray.xz * (2.65 - point.y) / max(ray.y, 0.001);
      float lamps = panel(roof,vec2(.55,1.3),vec2(3.2,.48))
                  + .72 * panel(roof,vec2(-1.28,-2.36),vec2(2.6,.68));
      vec2 wall = point.xy + ray.xy * (3.15 - abs(point.z)) / max(abs(ray.z), 0.001);
      lamps += panel(wall,vec2(2.1,2.38),vec2(4.5,.51))
             + .57 * panel(wall,vec2(-2.2,1.58),vec2(2.1,.28));
      float fresnel = pow(1.0 - clamp(dot(eye, normal), 0.0, 1.0), 4.0);
      ${
        windowPane
          ? `
        float glint = min(1.0,lamps);
        float sky = smoothstep(-.07,.83,ray.y);
        outgoingLight = min(outgoingLight*.055,vec3(.055)) + vec3(.009,.015,.017) + (.025+.045*sky)*fresnel;
        diffuseColor.a = min(.91,.52+.21*fresnel+.085*sky);
        outgoingLight += vec3(.85,.92,1.)*(.178*glint+.04*sky*sky);
        if (abs(cameraPosition.z)<0.76 && cameraPosition.x > -0.74 &&
            cameraPosition.x < 1.62 && cameraPosition.y < 1.41 && cameraPosition.y > 0.36) {
          diffuseColor.a = 0.16 + 0.14*fresnel;
          outgoingLight = vec3(0.064,0.073,0.075) + 0.03*glint;
        }
      `
          : `
        float horizon = smoothstep(-0.55, 0.08, ray.y);
        float bounce = smoothstep(0.14, 0.65, point.y);
        vec3 nWorld = transformDirectionByInverseViewMatrix(normal, viewMatrix);
        float sky = smoothstep(0.42, 0.99, nWorld.y);
        outgoingLight *= (.4+.29*bounce+.07*horizon)*(1.-.225*sky);
        outgoingLight += vec3(.042,.043,.045)*(1.-sky);
        // Long, diffused strips describe the shoulder without hiding the paint.
        outgoingLight += .175*bounce*exp(-pow(abs(ray.y-.16)*5.,2.));
        outgoingLight += fresnel*.092 + lamps*(.34+.3*fresnel);
      `
      }
      #include <opaque_fragment>
    `,
      )
  }
}

// Project in the moving part's coordinates. Curved housings and stamped
// panels share a continuous grain even where their mesh seams meet.
function surface(material: Material, atlas: T.Texture, tile: number) {
  material.customProgramCacheKey = () => 'surface'
  material.onBeforeCompile = (shader) => {
    shader.uniforms.finishAtlas = { value: atlas }
    shader.uniforms.grainEnabled = atlas.userData.grainEnabled
    shader.uniforms.finishTile = {
      value: new T.Vector4(
        tile % 2,
        tile < 2 ? 1 : 0,
        [4.3, 7.5, 2.8, 3.2][tile],
        [0.425, 0.438, 0.685, 0.49][tile],
      ),
    }
    shader.vertexShader =
      'varying vec3 localP, localN;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n localP = position; localN = normal;',
      )
    shader.fragmentShader =
      `
      varying vec3 localP, localN;
      uniform sampler2D finishAtlas;
      uniform float grainEnabled;
      uniform vec4 finishTile;
      float grainAt(vec2 uv) {
        return textureGrad(finishAtlas, finishTile.xy * 0.5 + 0.009 + fract(uv)*0.482,
          dFdx(uv)*0.482, dFdy(uv)*0.482).g;
      }
    ` +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
      #include <color_fragment>
      vec3 weights = pow(abs(normalize(localN)), vec3(5.0));
      vec3 coord = localP * finishTile.z;
      float grain = dot(weights, vec3(grainAt(coord.zy),grainAt(coord.zx),grainAt(coord.xy)))
          / max(dot(weights, vec3(1.0)), 0.0001) - finishTile.w;
      grain *= grainEnabled * (finishTile.w > 0.60 ? 0.54 : 1.0);
      diffuseColor.rgb *= clamp(1.0 + grain*3.4, 0.35, 1.85);
    `,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `
      #include <roughnessmap_fragment>
      roughnessFactor = clamp(roughnessFactor - grain*0.68,0.22,1.0);
    `,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
      #include <normal_fragment_maps>
      vec3 dxSurface = dFdx(vViewPosition);
      vec3 dySurface = dFdy(vViewPosition);
      normal = normalize(normal + 0.91*(dFdx(grain)*dxSurface/max(length(dxSurface),0.00001)
                            + dFdy(grain)*dySurface/max(length(dySurface),0.00001)));
    `,
        )
  }
}

export function builder(refresh?: () => void) {
  // Loading must not block interaction, break headless geometry tests or turn
  // parts black on a slow connection. Keep the untextured finishes on failure.
  const atlas = new T.Texture()
  atlas.userData.grainEnabled = { value: 0 }
  const textureReady =
    typeof document === 'undefined'
      ? Promise.resolve(false)
      : new T.ImageLoader().loadAsync(import.meta.env.BASE_URL + 'materials.jpg').then(
          (image) => {
            atlas.image = image
            atlas.needsUpdate = true
            atlas.userData.grainEnabled.value = 1
            refresh?.()
            return true
          },
          () => false,
        )
  const coating = paint('#666564', 0.55, 0.28)
  const casting = paint('#aaa8a3', 0.38, 0.61)
  const leather = paint('#2c2b2c', 0.36, 0.05)

  const parts: Part[] = []
  const body = paint('#e8e9e7', 0.165, 0.15),
    trim = paint('#303031', 0.39),
    black = paint('#151617', 0.54)
  const alloy = paint('#cececd', 0.33, 0.53),
    steel = paint('#81817f', 0.4, 0.64),
    chrome = paint('#f7f6f3', 0.106, 0.93)
  const glass = paint('#243630', 0.094, 0.085)
  glass.transparent = true
  glass.opacity = 0.41
  glass.depthWrite = false
  const rubber = paint('#404040', 0.56),
    fabric = paint('#3b586b', 0.83, 0),
    amber = paint('#f9820b', 0.25)
  const red = paint('#ac0412', 0.19, 0.25),
    lens = paint('#e0ecf1', 0.2, 0.34)
  const pale = paint('#ededeb', 0.39),
    gold = paint('#c49a50', 0.38, 0.55)
  const root = new T.Group()
  let group: T.Group
  function part(
    system: System,
    name: string,
    description: string,
    source: string,
    shift: Point,
    pivot: Point = [0, 0, 0],
    hinge?: Part['hinge'],
  ) {
    group = new T.Group()
    group.position.set(...pivot)
    group.name = name
    root.add(group)
    parts.push({
      system,
      name,
      description,
      source,
      group,
      shift: vector(shift),
      pivot: vector(pivot),
      hinge,
    })
  }
  function mesh(geo: T.BufferGeometry, mat: Material, p: Point = [0, 0, 0], rot: Point = [0, 0, 0]) {
    const obj = new T.Mesh(geo, mat)
    obj.position.set(...p).sub(group.position)
    obj.rotation.set(...rot)
    group.add(obj)
    return obj
  }
  function box(mat: Material, p: Point, size: Point, r = 0.008, rot?: Point) {
    return mesh(
      r
        ? new RoundedBoxGeometry(
            ...size,
            mat === body || mat === fabric ? 4 : Math.max(...size) < 0.35 ? 1 : 2,
            Math.min(r, Math.min(...size) / 2),
          )
        : new T.BoxGeometry(...size),
      mat,
      p,
      rot,
    )
  }
  function oval(mat: Material, p: Point, size: Point, rot?: Point) {
    return mesh(new T.SphereGeometry(1, 24, 14).scale(...size), mat, p, rot)
  }
  function cylinder(
    mat: Material,
    p: Point,
    r: number,
    h: number,
    axis: 'x' | 'y' | 'z' = 'y',
    segments = 32,
  ) {
    return mesh(new T.CylinderGeometry(r, r, h, segments), mat, p, [
      axis === 'z' ? Math.PI / 2 : 0,
      0,
      axis === 'x' ? Math.PI / 2 : 0,
    ])
  }
  function ring(mat: Material, p: Point, r: number, t: number, axis: 'x' | 'y' | 'z' = 'z') {
    return mesh(new T.TorusGeometry(r, t, t < 0.006 ? 6 : 9, r < 0.055 ? 28 : 52), mat, p, [
      axis === 'y' ? Math.PI / 2 : 0,
      axis === 'x' ? Math.PI / 2 : 0,
      0,
    ])
  }
  function pipe(mat: Material, r: number, points: Point[], steps = points.length * 3) {
    const path = points.map(vector)
    const closed = path.length > 3 && path[0].distanceToSquared(path[path.length - 1]) < 1e-12
    if (closed) path.pop()
    const curve = new T.CatmullRomCurve3(path, closed)
    return mesh(new T.TubeGeometry(curve, steps, r, r < 0.005 ? 6 : 10, closed), mat)
  }
  function grid(mat: Material, u: number, v: number, point: (a: number, b: number) => Point) {
    const vertices: number[] = [],
      indices: number[] = []
    const stride = v + 1
    const lattice = new Uint32Array((u + 1) * stride)
    const face = (a: number, b: number, c: number) => {
      if (a !== b && a !== c && b !== c) indices.push(a, b, c)
    }
    // A circular grid returns to its first column. At the pole of a
    // reflector or mirror a whole row may represent one point. Share those
    // vertices within this patch, never across independent moving panels.
    for (let i = 0; i <= u; i++)
      for (let j = 0; j <= v; j++) {
        const [x, y, z] = point(i / u, j / v)
        const k = i * stride + j
        const coincides = (slot: number) => {
          const start = lattice[slot] * 3
          return (
            Math.abs(vertices[start] - x) +
              Math.abs(vertices[start + 1] - y) +
              Math.abs(vertices[start + 2] - z) <
            1e-8
          )
        }
        if (j > 0 && coincides(k - 1)) lattice[k] = lattice[k - 1]
        else if (i > 0 && coincides(k - stride)) lattice[k] = lattice[k - stride]
        else if (i === u && coincides(j)) lattice[k] = lattice[j]
        else if (j === v && coincides(k - j)) lattice[k] = lattice[k - j]
        else {
          lattice[k] = vertices.length / 3
          vertices.push(x, y, z)
        }
        if (i && j) {
          face(lattice[k - stride - 1], lattice[k - stride], lattice[k - 1])
          face(lattice[k - stride], lattice[k], lattice[k - 1])
        }
      }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
    geo.setIndex(indices)
    geo.computeVertexNormals()
    mesh(geo, mat)
  }
  function badge(
    text: string,
    p: Point,
    size: Point,
    frontFace: boolean,
    background: string,
    ink: string,
    horizontal = false,
    yaw = frontFace ? -Math.PI / 2 : Math.PI / 2,
  ) {
    const mat = paint('#ffffff', 0.4, 0.15)
    const geo = new T.PlaneGeometry(size[2], size[1])
    if (horizontal) geo.rotateX(-Math.PI / 2)
    const plate = mesh(geo, mat, p, [0, yaw, 0])
    if (typeof document === 'undefined') return plate
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 128
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = background
    ctx.fillRect(0, 0, 512, 128)
    ctx.fillStyle = ink
    ctx.font = 'bold 103px Arial'
    ctx.textAlign = 'center'
    ctx.fillText(text, 256, 101, 474)
    mat.map = new T.CanvasTexture(canvas)
    mat.map.anisotropy = 8
    mat.map.colorSpace = T.SRGBColorSpace
    return plate
  }

  // Batch fixed details by material within a selectable, independently moving part.
  function finish() {
    for (const { group } of parts) {
      const batches = new Map<Material, T.BufferGeometry[]>()
      for (const obj of group.children as T.Mesh<T.BufferGeometry, Material>[]) {
        obj.updateMatrix()
        const geo = obj.geometry
        // Preserve shared vertices in curved surfaces. RoundedBoxGeometry
        // has no index, so supply one for merging with indexed geometry.
        if (!geo.index) geo.setIndex(Array.from({ length: geo.attributes.position.count }, (_, i) => i))
        geo.applyMatrix4(obj.matrix)
        geo.deleteAttribute('uv1')
        if (!obj.material.map) geo.deleteAttribute('uv')
        if (!batches.has(obj.material)) batches.set(obj.material, [])
        batches.get(obj.material)!.push(geo)
      }
      group.clear()
      for (const [mat, geometries] of batches) {
        const object = new T.Mesh(mergeGeometries(geometries), mat.clone())
        if (mat === body || mat === glass) studioFinish(object.material, mat === glass)
        if (mat === trim || mat === black || mat === rubber || mat === leather)
          surface(object.material, atlas, 0)
        if (mat === fabric) surface(object.material, atlas, 1)
        if (mat === casting || mat === steel || mat === alloy) surface(object.material, atlas, 2)
        if (mat === coating) surface(object.material, atlas, 3)
        group.add(object)
      }
    }
    return { root, parts, atlas, textureReady }
  }
  return {
    leather,
    coating,
    casting,
    part,
    mesh,
    box,
    oval,
    cylinder,
    ring,
    pipe,
    grid,
    badge,
    body,
    trim,
    black,
    alloy,
    steel,
    chrome,
    glass,
    rubber,
    fabric,
    amber,
    red,
    lens,
    pale,
    gold,
    finish,
  }
}
export type Builder = ReturnType<typeof builder>
