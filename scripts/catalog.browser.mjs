// oxlint-disable-next-line no-unused-expressions -- Executed by the Playwright CLI
async (page) => {
  await page.reload()
  await page.evaluate(async () => (await import('/scripts/catalog.ts')).renderCatalog())
  await page.locator('canvas').screenshot({ path: 'public/catalog.png', omitBackground: true })
  await page.reload()
}
