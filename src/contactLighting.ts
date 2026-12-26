import * as T from 'three'

// Sample nearby surfaces in view space, so the distance falloff follows
// the size of the real parts at every zoom level. A depth-only pass keeps
// the canvas MSAA, transparent background and normal tone mapping intact.
export function contactLighting(renderer: T.WebGLRenderer, camera: T.PerspectiveCamera, scene: T.Scene) {
  const depth = new T.WebGLRenderTarget(1, 1, {
    depthTexture: new T.DepthTexture(1, 1),
  })
  const override = new T.MeshDepthMaterial({ side: T.DoubleSide, colorWrite: false })
  const resolution = new T.Vector2()
  const projection = new T.Vector4()
  const strength = { value: 0 }
  const translucent: T.Mesh[] = []
  scene.traverse((obj) => {
    if (!(obj instanceof T.Mesh)) return
    const mat: T.Material = obj.material
    if (mat.transparent) {
      translucent.push(obj)
      return
    }
    const compile = mat.onBeforeCompile
    const key = mat.customProgramCacheKey()
    mat.customProgramCacheKey = () => 'contact-' + key
    mat.onBeforeCompile = function (shader, context) {
      compile.call(this, shader, context)
      shader.uniforms.contactMap = { value: depth.depthTexture }
      shader.uniforms.viewportSize = { value: resolution }
      shader.uniforms.cameraTerms = { value: projection }
      shader.uniforms.contactStrength = strength
      shader.fragmentShader =
        `
        uniform sampler2D contactMap;
        uniform vec2 viewportSize;
        uniform vec4 cameraTerms;
        uniform float contactStrength;
        float contactShade(vec3 point, vec3 norm) {
          vec2 uv0 = gl_FragCoord.xy / viewportSize;
          float span = clamp(-point.z * 0.045, 0.046, 0.14);
          float angle = 6.283185 * fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(0.06711,0.005838))));
          vec2 dir = vec2(cos(angle),sin(angle));
          float total = 0.0;
          for (int i=0; i<16; i++) {
            float t = (float(i)+1.0)/16.0;
            vec2 uv = uv0 + dir * (0.024 + t*t) * span / (-2.0 * point.z * cameraTerms.xy);
            float d = texture2D(contactMap,uv).r;
            float z = cameraTerms.z / (1.0 - d * cameraTerms.w);
            vec3 delta = vec3((uv*2.0-1.0)*cameraTerms.xy,-1.0)*z - point;
            float dist = max(length(delta),0.00001);
            float bias = max(0.00046, -point.z*0.00036);
            total += max(0.0,(dot(delta,norm)-bias)/dist - 0.035) * (1.0-smoothstep(span*0.36, span*1.35, dist));
            dir = mat2(-0.73737,0.67549,-0.67549,-0.73737) * dir;
          }
          return exp(-total*0.345);
        }
      ` +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
        if (contactStrength > 0.0) outgoingLight *= contactShade(-vViewPosition, normal);
        #include <opaque_fragment>
      `,
        )
    }
  })
  return {
    prepare(enabled: boolean) {
      strength.value = enabled ? 1 : 0
      if (!enabled) return
      renderer.getDrawingBufferSize(resolution)
      const scale = Math.min(1, Math.sqrt(1700000 / (resolution.x * resolution.y)))
      depth.setSize(Math.ceil(resolution.x * scale), Math.ceil(resolution.y * scale))
      const terms = camera.projectionMatrix.elements
      projection.set(1 / terms[0], 1 / terms[5], camera.near, 1 - camera.near / camera.far)
      const visible = translucent.filter((obj) => obj.visible)
      for (const obj of visible) obj.visible = false
      scene.overrideMaterial = override
      renderer.setRenderTarget(depth)
      renderer.render(scene, camera)
      renderer.setRenderTarget(null)
      scene.overrideMaterial = null
      for (const obj of visible) obj.visible = true
    },
    dispose() {
      depth.dispose()
      override.dispose()
    },
  }
}
