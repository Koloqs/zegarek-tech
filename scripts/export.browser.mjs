// oxlint-disable-next-line no-unused-expressions -- invoked through Playwright CLI
async (page) => {
  await page.reload()
  const download = page.waitForEvent('download', { timeout: 60000 })
  const count = await page.evaluate(async () => {
    const { GLTFExporter } = await import('/node_modules/three/examples/jsm/exporters/GLTFExporter.js')
    const { builder } = await import('/src/model.ts')
    const build = builder()
    for (const [name, value] of Object.entries(build)) if (value.isMaterial) value.name = name
    for (const [file, name] of [
      ['body', 'bodywork'],
      ['chassis', 'chassis'],
      ['engine', 'engine'],
      ['cabin', 'cabin'],
    ])
      (await import('/src/' + file + '.ts'))[name](build)
    const { root, parts, atlas } = build.finish()
    for (const p of parts) {
      p.group.userData.system = p.system
      p.group.children.forEach((m, i) => {
        m.name = p.name + ' / ' + (m.material.name || i)
      })
    }
    const data = await new GLTFExporter().parseAsync(root, { binary: true })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([data], { type: 'model/gltf-binary' }))
    link.download = 'Almera.glb'
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 10000)
    atlas.dispose()
    return parts.length
  })
  await (await download).saveAs('.dream-loop/Almera.glb')
  return count
}
