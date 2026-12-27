// oxlint-disable-next-line no-unused-expressions -- invoked through Playwright CLI
async (page) => {
  const golf = new URL(page.url()).searchParams.get('car') === 'golf'
  const asset = golf ? 'golf' : 'c3'
  const url = new URL('?car=' + asset, page.url()).href
  const errors = []
  const check = (ok, label) => {
    if (!ok) throw new Error(label)
  }
  const action = (p, name) => p.getByRole('button', { name, exact: true })
  page.on('pageerror', (e) => errors.push(e.message))
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto(url)
  await page.locator('.catalogHead small').filter({ hasText: /^[1-9]\d+$/ }).waitFor({ timeout: 15000 })
  const count = Number(await page.locator('.catalogHead small').innerText())
  check(count >= 90, 'Brak części ' + asset)
  const camera = page.getByRole('combobox')
  const views = await camera.locator('option').allTextContents()
  check(views.length === 8, 'Kamery ' + asset)
  for (const label of views) {
    await camera.selectOption({ label })
    await page.waitForTimeout(1000)
    check(
      await page.locator('.studio canvas').evaluate((el) => !el.getContext('webgl2').isContextLost()),
      label,
    )
  }
  await action(page, 'Przywróć widok').click()
  await action(page, 'Studio').click()
  const dialog = page.getByRole('dialog')
  const images = []
  const frames = ['Nadwozie', 'Kabina', 'Silnik', 'Podwozie']
  if (!golf) frames.push('Tył')
  for (const label of frames) {
    await action(dialog, label).click()
    const src = await dialog.locator('img').evaluate(async (img) => {
      await img.decode()
      return img.currentSrc
    })
    check(src.includes('/' + asset + '-') && !images.includes(src), label)
    images.push(src)
  }
  await page.keyboard.press('Escape')
  if (golf) {
    await page.getByRole('textbox').fill('listwa mpi')
    await page.locator('.partRow').filter({ hasText: 'Listwa MPI' }).click()
    await action(page, 'Zasada działania').click()
    await page.getByRole('dialog').getByText(/pośredni wtrysk benzyny/).waitFor({ timeout: 5000 })
    await page.goto(url)
    await page.locator('.loading').waitFor({ state: 'hidden' })
  }
  const expectedPart = golf ? 'Świece zapłonowe' : 'Bęben'
  await page.getByRole('textbox').fill(golf ? 'swiece zaplonowe' : 'hamulec tył')
  await page.locator('.partRow').filter({ hasText: expectedPart }).first().click()
  check(
    await page
      .locator('.details h2')
      .innerText()
      .then((s) => s.includes(expectedPart)),
    expectedPart,
  )
  const mobile = await page
    .context()
    .browser()
    .newContext({
      isMobile: true,
      hasTouch: true,
      viewport: { width: 393, height: 852 },
      deviceScaleFactor: 1.5,
    })
  try {
    const phone = await mobile.newPage()
    phone.on('pageerror', (e) => errors.push(e.message))
    await phone.goto(url)
    await phone.locator('.loading').waitFor({ state: 'hidden' })
    await action(phone, 'Studio').tap()
    await action(phone.getByRole('dialog'), 'Silnik').tap()
    await action(phone, 'Otwórz w 3D').tap()
    check((await phone.getByRole('combobox').inputValue()) === 'Komora silnika', 'Kamera silnika')
    await action(phone, 'Przywróć widok').tap()
    for (const joint of ['Maska', 'Drzwi', 'Bagażnik']) {
      const button = action(phone, joint)
      await button.tap()
      check((await button.getAttribute('aria-pressed')) === 'true', joint)
    }
    await action(phone, 'Przywróć widok').tap()
    await phone.locator('.openDrawer').tap()
    await phone.getByRole('textbox').fill('alternator')
    await phone.locator('.partRow').first().tap()
    check((await phone.locator('.details h2').innerText()) === 'Alternator', 'Katalog dotykowy')
    check(await phone.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Szerokość')
  } finally {
    await mobile.close()
  }
  check(!errors.length, errors.join(', '))
  return { count, views, images, touch: true }
}
