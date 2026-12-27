// oxlint-disable-next-line no-unused-expressions -- invoked through Playwright CLI
async (page) => {
  await page.waitForLoadState('networkidle')
  const download = page.waitForEvent('download', { timeout: 60000 })
  const key = new URL(page.url()).searchParams.get('car')
  const car = key === 'golf' ? 'Golf' : key === 'c3' ? 'C3' : 'Almera'
  const count = await page.evaluate(async (vehicle) => {
    const { GLTFExporter } = await import('/node_modules/three/examples/jsm/exporters/GLTFExporter.js')
    const { assemble } = await import('/src/assembly.ts')
    let shell
    if (vehicle !== 'Almera') {
      const { GLTFLoader } = await import('/node_modules/three/examples/jsm/loaders/GLTFLoader.js')
      shell = (await new GLTFLoader().loadAsync('./' + vehicle.toLowerCase() + '.glb')).scene
      shell.userData.vehicle = vehicle.toLowerCase()
    }
    const { root, parts, atlas } = assemble(shell)
    for (const p of parts) {
      p.group.userData.system = p.system
      p.group.children.forEach((m, i) => {
        m.name = p.name + ' / ' + (m.material.name || i)
      })
    }
    const data = await new GLTFExporter().parseAsync(root, { binary: true })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([data], { type: 'model/gltf-binary' }))
    link.download = vehicle + '.glb'
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 10000)
    atlas.dispose()
    return parts.length
  }, car)
  await (await download).saveAs('.dream-loop/' + car + '.glb')
  return count
}
