// oxlint-disable-next-line no-unused-expressions -- Executed by the Playwright CLI
async (page) => {
  await page.reload()
  await page.evaluate(async () => (await import('/scripts/catalog.ts')).renderCatalog())
  const key = new URL(page.url()).searchParams.get('car')
  await page.locator('canvas').screenshot({
    path: key === 'c3' || key === 'golf' ? 'public/' + key + '-catalog.png' : 'public/catalog.png',
    omitBackground: true,
  })
  await page.reload()
}
