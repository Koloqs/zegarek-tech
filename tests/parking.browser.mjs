// oxlint-disable-next-line no-unused-expressions -- Playwright CLI evaluates this file as a function.
async (page) => {
  const app = new URL('/', page.url()).href
  const filter = target => target.getByRole('combobox', { name: 'Filtr miejsc' })
  const results = target => target.getByRole('list', { name: 'Lista obiektów parkingowych' }).getByRole('button')
  const school = target => target.locator('.school-pin')
  const details = target => target.getByRole('article', { name: /Parking|Stanowisko|Zatoka/ })
  function check(condition, message) {
    if (!condition) throw new Error(message)
  }

  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto(app)
  await results(page).first().waitFor()
  await page.locator('.leaflet-tile-loaded').first().waitFor()
  const total = await results(page).count()
  check(total > 2, 'Brak produkcyjnego katalogu')
  check(await page.locator('.parking-pin').count() >= total, 'Nie wszystkie obiekty są na domyślnej mapie')
  const desktop = await page.locator('.map-frame').boundingBox()
  check(desktop && desktop.height < 750 && desktop.height > 450, 'Lista rozciąga mapę na desktopie')

  await filter(page).selectOption('private')
  check(await results(page).count() > 0 && await results(page).count() < total, 'Filtr prywatnych miejsc nie uwzględnia danych')
  await results(page).first().click()
  await details(page).getByText('Zakaz lub brak dostępu', { exact: true }).waitFor()
  await details(page).getByRole('link', { name: 'Otwórz obiekt w OpenStreetMap' }).waitFor()
  await page.keyboard.press('Escape')
  await details(page).waitFor({ state: 'hidden' })
  await page.getByRole('button', { name: 'Pokaż wszystkie' }).click()
  check(await results(page).count() === total, 'Reset nie odtwarza wszystkich wyników')
  await page.getByRole('searchbox').fill('qwertyniematakiegomiejsca')
  await page.getByText('Brak wyników dla tych ustawień.').waitFor()
  await page.getByRole('button', { name: 'Pokaż wszystkie' }).click()
  await page.getByRole('button', { name: 'Pokaż cały obszar 500 m' }).click()

  await page.route('**/parking-data.json', route => route.fulfill({ status: 503, body: 'Unavailable' }))
  await page.reload()
  await page.getByText('Wyświetlamy ostatnie zapisane dane.').waitFor()
  check(await results(page).count() === total, 'Błąd serwera usuwa zapisany katalog')
  await school(page).waitFor()
  await page.unroute('**/parking-data.json')
  await page.getByRole('button', { name: 'Wczytaj ponownie' }).click()
  await page.getByText('Wyświetlamy ostatnie zapisane dane.').waitFor({ state: 'hidden' })

  const browser = page.context().browser()
  check(browser, 'Wymagana sesja Playwright zarządzana przez CLI')
  const mobile = await browser.newContext({
    viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1,
  })
  try {
    const phone = await mobile.newPage()
    await mobile.route('**/parking-data.json', route => route.fulfill({ status: 503, body: 'Unavailable' }))
    await phone.goto(app)
    await phone.getByText('Dane parkingowe są chwilowo niedostępne.').waitFor()
    await school(phone).waitFor()
    await mobile.unroute('**/parking-data.json')
    await phone.getByRole('button', { name: 'Wczytaj ponownie' }).tap()
    await results(phone).first().waitFor()
    check(await phone.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Poziomy scroll na telefonie')
    check(await phone.locator('.parking-pin').count() >= total, 'Telefon nie pokazuje wszystkich oznaczeń')
    const before = await phone.locator('.map-frame').boundingBox()
    check(before && before.height > 300 && before.height < 570, 'Mapa nie mieści się na ekranie telefonu')
    await phone.getByRole('button', { name: 'Powiększ' }).tap()
    await phone.getByRole('button', { name: 'Pokaż cały obszar 500 m' }).tap()
    await filter(phone).selectOption('private')
    const marker = phone.locator('.parking-pin .parking-mark').first()
    await marker.tap({ position: { x: 8, y: 8 }, timeout: 5000 })
    await details(phone).waitFor()
    const drawer = await details(phone).boundingBox()
    check(drawer && drawer.height < 844 * .6 && Math.abs(drawer.y + drawer.height - 844) < 3, 'Szczegóły nie otwierają się jako panel dolny')
    await phone.getByRole('button', { name: 'Zamknij szczegóły' }).tap()
    await details(phone).waitFor({ state: 'hidden' })
  } finally {
    await mobile.close()
  }
  return { desktopObjects: total, mobile: 'touch, drawer, zoom, retries', cache: 'validated after HTTP 503' }
}
