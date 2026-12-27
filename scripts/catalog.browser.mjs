// oxlint-disable-next-line no-unused-expressions -- Executed by the Playwright CLI
async (page) => {
  await page.reload()
  await page.evaluate(async () => (await import('/scripts/catalog.ts')).renderCatalog())
  const c3 = new URL(page.url()).searchParams.get('car') === 'c3'
  await page.locator('canvas').screenshot({
    path: c3 ? 'public/c3-catalog.png' : 'public/catalog.png',
    omitBackground: true,
  })
  await page.reload()
}
