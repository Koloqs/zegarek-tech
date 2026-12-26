// oxlint-disable-next-line no-unused-expressions -- Playwright CLI evaluates this file as a function.
async (page) => {
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (entry) => {
    if (entry.type() === 'error' && /WebGL|shader/i.test(entry.text())) errors.push(entry.text())
  })
  function check(condition, message) {
    if (!condition) throw new Error(message)
  }
  const button = (name) => page.getByRole('button', { name, exact: true })
  const click = (name) => button(name).click()
  const canvas = page.locator('.studio canvas')
  const slider = page.getByRole('slider')
  const catalog = page.locator('.catalogHead small')
  const parts = page.locator('.partRow')
  const search = page.getByRole('textbox', { name: 'Szukaj części' })
  const pressed = async (locator) => (await locator.getAttribute('aria-pressed')) === 'true'
  const spread = async () => {
    for (const [key, value] of [
      ['End', '100'],
      ['Home', '0'],
    ]) {
      await slider.press(key)
      check((await slider.inputValue()) === value, 'Suwak ' + key)
    }
  }
  await page.setViewportSize({ width: 1366, height: 800 })
  await page.reload()
  await page.locator('.loading').waitFor({ state: 'hidden' })
  await catalog.waitFor()
  check(
    await canvas.evaluate((el) => el.getContext('webgl2')?.isContextLost() === false && el.width > 0),
    'Brak aktywnego kontekstu WebGL 2',
  )
  const total = Number(await catalog.innerText())
  check(total >= 105, 'Niepełny katalog')
  const gallery = page.getByRole('dialog', { name: 'Studio' })
  await click('Studio')
  for (const [i, label] of ['Nadwozie', 'Kabina', 'Silnik', 'Podwozie'].entries()) {
    if (i) await page.keyboard.press('ArrowRight')
    check(await pressed(gallery.getByRole('button', { name: label, exact: true })), label)
    const dimensions = await gallery.locator('img').evaluate(async (img) => {
      await img.decode()
      return [img.naturalWidth, img.naturalHeight, img.currentSrc]
    })
    check(
      dimensions[0] === (i ? 2240 : 3200) && dimensions[1] === (i ? 1400 : 2000),
      'Rozdzielczość ' + label,
    )
    check(
      dimensions[2] === (await gallery.locator('a[download]').evaluate((a) => a.href)),
      'Pobieranie ' + label,
    )
  }
  await page.keyboard.press('Escape')
  await gallery.waitFor({ state: 'hidden' })
  await page.keyboard.press('/')
  await page.locator('.search input:focus').waitFor({ timeout: 1800 })
  await page.keyboard.press('Escape')
  await click('Automatyczny obrót')
  check(await pressed(button('Automatyczny obrót')), 'Start obrotu')
  await page.waitForTimeout(370)
  await canvas.click()
  check(!(await pressed(button('Automatyczny obrót'))), 'Zatrzymanie obrotu dotknięciem')
  await click('Przywróć widok')
  await page.waitForTimeout(1000)
  const rect = await canvas.boundingBox()
  const x = rect.x + rect.width / 2,
    y = rect.y + rect.height / 2
  await page.mouse.move(x - 1, y)
  await page.mouse.move(x, y)
  const hint = page.locator('.partHint')
  await hint.waitFor({ timeout: 2600 })
  const label = await hint.innerText()
  await page.mouse.click(x, y)
  const detail = page.locator('.details h2')
  await detail.waitFor()
  const picked = await detail.innerText()
  check(label === picked, 'Podpowiedź wskazuje inną część')
  await click('Wstecz')
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + 95, y + 30, { steps: 5 })
  await page.mouse.up()
  await page.mouse.wheel(0, -153)
  check(!(await detail.isVisible()), 'Obrót wybiera część')
  await click('Przywróć widok')
  // Compare the body after the hinges have actually settled. Clicking
  // twice in the same frame never exercised the end of the animation.
  const bodyFrame = async () => {
    await page.mouse.move(7, 14)
    await page.waitForTimeout(1400)
    const clip = { x: rect.x + 85, y: rect.y + 170, width: 807, height: 420 }
    return (await page.screenshot({ clip, scale: 'css' })).toString('base64')
  }
  const before = await bodyFrame()
  for (const opened of [true, false]) {
    for (const name of ['Maska', 'Drzwi', 'Bagażnik']) {
      await click(name)
      check((await pressed(button(name))) === opened, name)
    }
    if (opened) await page.waitForTimeout(1200)
  }
  const after = await bodyFrame()
  const changed = await page.evaluate(
    async (images) => {
      const read = async (data) => {
        const img = new Image()
        img.src = 'data:image/png;base64,' + data
        await img.decode()
        const canvas = new OffscreenCanvas(img.width, img.height)
        const context = canvas.getContext('2d')
        context.drawImage(img, 0, 0)
        return context.getImageData(0, 0, img.width, img.height).data
      }
      const [a, b] = await Promise.all(images.map(read))
      let count = 0
      for (let i = 0; i < a.length; i += 4) {
        if (
          Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2])) > 12
        )
          count++
      }
      return count
    },
    [before, after],
  )
  check(changed < 100, 'Zmiana obrysu po zamknięciu paneli w pikselach: ' + changed)
  await spread()
  const rows = page.locator('.row')
  const groups = (await rows.allInnerTexts()).slice(1)
  check(groups.length === 7, 'Brakuje układów')
  let count = 0
  for (const name of groups) {
    await click(name)
    await parts.first().waitFor()
    count += await parts.count()
    await spread()
    await parts.first().click()
    await detail.waitFor()
    check(await page.locator('.details a').first().getAttribute('href'), 'Brak źródła')
    await click('Wstecz')
    await click('Wstecz')
  }
  check(count === total, 'Nie wszystkie części są dostępne w katalogu')
  await search.fill('nieznany-element')
  check((await parts.count()) === 0, 'Pusta lista')
  await search.fill('turbosprezarka')
  await parts.first().click()
  check((await detail.innerText()) === 'Turbosprężarka', 'Wyszukiwanie')
  await click('Zasada działania')
  check(await pressed(page.locator('.topics button').nth(1)), 'Lekcja wybranej części')
  await page.keyboard.press('Escape')
  await click('Pokaż w zespole')
  await click('Izoluj część')
  await click('Położenie w aucie')
  await click('Wyłącz prześwietlenie')
  await click('Przywróć widok')
  const camera = page.getByRole('combobox')
  const views = await camera.locator('option').allInnerTexts()
  for (const view of views) {
    await camera.selectOption({ label: view })
    check((await camera.inputValue()) === view, view)
  }
  // Check visible components at the fixed 1366 × 800 test viewport. This
  // also catches meshes attached to the wrong part during batching.
  const inspected = []
  for (const [view, u, v, name] of [
    ['Kabina', 0.36, 0.48, 'Kierownica i kolumna'],
    ['Kabina', 0.412, 0.316, 'Deska rozdzielcza'],
    ['Podwozie', 0.68, 0.54, 'Zbiornik paliwa'],
    ['Komora silnika', 0.45, 0.42, 'Pokrywa zaworów'],
  ]) {
    await camera.selectOption({ label: view })
    await page.waitForTimeout(1000)
    const box = await canvas.boundingBox()
    await page.mouse.click(box.x + u * box.width, box.y + v * box.height)
    const actual = await detail.innerText({ timeout: 3500 })
    check(actual === name, view + ' — wskazano ' + actual + ', oczekiwano ' + name)
    inspected.push(actual)
    await click('Wstecz')
  }
  await click('Przywróć widok')
  await click('Powiększ widok')
  await page.keyboard.press('Escape')
  await catalog.waitFor()
  for (const name of ['Sterowanie', 'Źródła i założenia']) {
    await click(name)
    await page.getByRole('dialog', { name }).waitFor()
    await page.keyboard.press('Escape')
  }
  const lessons = ['Diesel', 'Turbo', 'Napęd', 'Chłodzenie', 'Hamulce']
  for (const name of lessons) {
    await click('Jak to działa')
    await page.locator('.topics button').filter({ hasText: name }).click()
    const stages = page.locator('.stages button')
    await click('Odtwórz')
    if (name === 'Diesel')
      await page
        .locator('.stages button[aria-pressed="true"]')
        .filter({ hasText: '2' })
        .waitFor({ timeout: 8000 })
    await click('Pauza')
    if (name === 'Napęd') {
      const speed = page.locator('.gearbox p')
      check((await speed.innerText()).includes('154'), 'Obroty na pierwszym biegu')
      await page.locator('.gearbox button').last().click()
      check((await speed.innerText()).includes('816'), 'Obroty na piątym biegu')
    }
    await stages.last().click()
    check(await pressed(stages.last()), name)
    await click('Zobacz w 3D')
    await button('Pokaż w zespole').waitFor()
    await click('Przywróć widok')
  }
  for (const [width, height] of [
    [390, 844],
    [320, 640],
    [844, 390],
    [568, 320],
  ]) {
    await page.setViewportSize({ width, height })
    await page.locator('.openDrawer').click()
    await search.fill('tlok 1')
    await parts.first().click()
    await detail.waitFor()
    await click('Pokaż w zespole')
    await click('Przywróć widok')
    if (height > 540) await spread()
    check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Szerokość ' + width)
    const drawer = await page.locator('.openDrawer').boundingBox()
    const panel = await page.locator('.openers').boundingBox()
    check(
      drawer.y >= panel.y + panel.height || drawer.x + drawer.width <= panel.x,
      'Nachodzące kontrolki ' + width,
    )
  }
  // A narrow mouse viewport alone does not exercise OrbitControls' touch handlers.
  const context = await page
    .context()
    .browser()
    .newContext({
      isMobile: true,
      hasTouch: true,
      viewport: { width: 393, height: 852 },
      deviceScaleFactor: 1.5,
    })
  let tapped
  try {
    const mobile = await context.newPage()
    mobile.on('pageerror', (error) => errors.push(error.message))
    const action = (name) => mobile.getByRole('button', { name, exact: true })
    await mobile.goto(page.url())
    await mobile.locator('.openDrawer').waitFor()
    await action('Studio').tap()
    await mobile.getByRole('dialog').getByRole('button', { name: 'Silnik', exact: true }).tap()
    await action('Otwórz w 3D').tap()
    check((await mobile.getByRole('combobox').inputValue()) === 'Komora silnika', 'Kamera ze studia')
    await action('Przywróć widok').tap()
    for (const name of ['Maska', 'Drzwi', 'Bagażnik']) {
      await action(name).tap()
      check(await pressed(action(name)), 'Dotyk ' + name)
    }
    await action('Przywróć widok').tap()
    await mobile.locator('.openDrawer').tap()
    await mobile.getByRole('textbox').fill('alternator')
    await mobile.locator('.partRow').first().tap()
    const title = mobile.locator('.details h2')
    check((await title.innerText()) === 'Alternator', 'Wybór z katalogu na telefonie')
    await action('Położenie w aucie').tap()
    await action('Przywróć widok').tap()
    await mobile.waitForTimeout(1000)
    await mobile.locator('.studio canvas').tap()
    tapped = await title.innerText()
    check(tapped.length > 0, 'Wybór części dotykiem')
  } finally {
    await context.close()
  }
  const fallback = await page.context().newPage()
  try {
    await fallback.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function (type, ...args) {
        return type.startsWith('webgl') ? null : original.call(this, type, ...args)
      }
    })
    await fallback.goto(page.url())
    await fallback.locator('.still button').click({ timeout: 5000 })
    const still = fallback.getByRole('dialog', { name: 'Studio' })
    await still.getByRole('button', { name: 'Kabina' }).click()
    await still.locator('img').evaluate((img) => img.decode())
    check(!(await still.getByText('Otwórz w 3D').isVisible()), 'WebGL niedostępny')
  } finally {
    await fallback.close()
  }
  check(!errors.length, errors.join(', '))
  return { total, changed, picked, tapped, inspected, groups, views, lessons }
}
