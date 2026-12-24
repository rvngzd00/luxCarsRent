import { chromium, webkit, firefox } from 'playwright'
import assert from 'node:assert/strict'
import { copy } from '../src/locales/copy.js'
const url = process.env.QA_URL || 'http://127.0.0.1:4173/'
const engine = process.env.ENGINE || 'chromium'
const browser = await { chromium, webkit, firefox }[engine].launch(
    engine === 'chromium' ? { args: ['--enable-unsafe-swiftshader'] } : {},
  ),
  errors = []
console.log(engine, browser.version(), url)
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, timezoneId: 'America/New_York' })
const loc = (s) => page.locator(s),
  click = (s) => loc(s).click(),
  pause = (ms) => page.waitForTimeout(ms)
page.setDefaultTimeout(35000)
function watch(page) {
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push([r.status(), r.url()])
  })
  page.on('request', (r) => {
    if (r.method() !== 'GET' || (!r.url().startsWith(url) && /^https?:/.test(r.url())))
      errors.push([r.method(), r.url()])
  })
}
watch(page)
const snap = async (name, p = page) => {
  await p.waitForTimeout(380)
  await p.screenshot({ path: 'docs/private-garage/screenshots/' + name + '.png' })
}
const scroll = async (s) => {
  await loc(s).evaluate((e) => e.scrollIntoView({ behavior: 'instant', block: 'start' }))
  await pause(450)
}
const language = async (l) => {
  await loc('.language select').selectOption(l)
  await page.waitForFunction((l) => document.documentElement.lang === l, l)
  assert((await page.title()).includes(copy[l].profileLabel))
}
const passed = (s) => console.log('PASS', s)
const fits = async (p = page) => {
  const x = await p.evaluate(() => [
    innerWidth,
    document.documentElement.scrollWidth,
    ...[
      ...document.querySelectorAll(
        'h1,h2,.form-grid,.controls,.stage-nav,.hero-stage,.header,.model-details,.hero-actions,.dialog-inner,.choices,.showroom-grid',
      ),
    ]
      .filter((e) => e.scrollWidth > e.clientWidth + 1)
      .map((e) => [e.className, e.scrollWidth, e.clientWidth]),
  ])
  assert.deepEqual(x, [x[0], x[0]])
}
try {
  await page.addInitScript(() => {
    window.paintTimes = {}
    for (const type of ['largest-contentful-paint', 'layout-shift'])
      if (PerformanceObserver.supportedEntryTypes.includes(type))
        new PerformanceObserver((l) => {
          for (const e of l.getEntries())
            if (type === 'layout-shift') {
              if (!e.hadRecentInput) paintTimes.shift = (paintTimes.shift || 0) + e.value
            } else paintTimes.lcp = e.startTime
        }).observe({ type, buffered: true })
  })
  await page.goto(url)
  await page.waitForSelector('h1')
  await page.evaluate(() => document.fonts.ready)
  await pause(850)
  console.log(
    'Initial sample',
    await page.evaluate(() => ({
      paint: paintTimes,
      resources: performance
        .getEntriesByType('resource')
        .map((e) => [e.name.split('/').pop(), e.transferSize]),
      dcl: performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd,
    })),
  )
  assert.equal(await loc('html').getAttribute('lang'), 'lv')
  assert.equal(await loc('meta[name=robots]').getAttribute('content'), 'noindex,nofollow')
  assert.equal(await loc('.demo-strip').innerText(), copy.lv.demo)
  assert.equal(await loc('a[href^="tel:"],form[action]').count(), 0)
  assert((await loc('.contact-listing').innerText()).includes('+371 27 777 002'))
  await loc(
    engine === 'chromium' ? '.hero-stage .ready' : '.hero-stage .ready, .hero-stage span:not(:empty)',
  ).waitFor()
  passed('demo identity, LV default and noindex')
  if (engine === 'chromium') await snap('desktop-lv')
  for (const [width, height] of [
    [320, 720],
    [375, 812],
    [390, 844],
    [430, 932],
    [768, 1024],
    [1024, 768],
    [1280, 720],
    [1440, 900],
    [1920, 1080],
    [2560, 1440],
    [844, 390],
    [720, 450],
  ]) {
    await page.setViewportSize({ width, height })
    for (const l of ['ru', 'lv', 'en']) {
      await language(l)
      await page.evaluate(() => document.fonts.ready)
      await fits()
      if (
        engine === 'chromium' &&
        ((l === 'ru' && [320, 1440].includes(width)) || (l === 'en' && [1920, 2560, 844].includes(width)))
      )
        await snap('hero-' + width + '-' + l)
    }
    passed(width + ' x ' + height + ' LV EN RU')
  }
  if (engine !== 'chromium') {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await click('.mobile-menu')
    await click('#primary a[href="#booking"]')
    await click('.booking-form button')
    await loc('#form-error').waitFor()
    passed('mobile menu and invalid form')
  } else {
    await page.setViewportSize({ width: 1440, height: 900 })
    await pause(650)
    assert.equal(await loc('.hero-sticky').evaluate((el) => getComputedStyle(el).position), 'sticky')
    async function jump(i) {
      await loc('.stage-nav button').nth(i).click()
      await pause(1450)
      assert.equal(await loc('.stage-nav button').nth(i).getAttribute('aria-pressed'), 'true')
    }
    await jump(2)
    await snap('hero-detail')
    await page.setViewportSize({ width: 1280, height: 800 })
    await pause(520)
    await jump(1)
    await jump(0)
    await page.setViewportSize({ width: 1440, height: 900 })
    await pause(480)
    await click('.lamps')
    assert.equal(await loc('.lamps').getAttribute('aria-pressed'), 'false')
    await pause(900)
    await snap('headlights-off')
    await click('.lamps')
    await loc('.turn input').press('ArrowRight')
    assert(Number(await loc('.turn input').inputValue()) > 0)
    await click('.turn button:last-child')
    assert.equal(Number(await loc('.turn input').inputValue()), 0)
    const heroBox = await loc('.hero-stage').boundingBox()
    await page.mouse.move(heroBox.x + heroBox.width * 0.7, heroBox.y + heroBox.height * 0.6)
    await page.mouse.down()
    await page.mouse.move(heroBox.x + heroBox.width * 0.82, heroBox.y + heroBox.height * 0.6, { steps: 4 })
    await page.mouse.up()
    assert(Number(await loc('.turn input').inputValue()) > 0.5)
    passed('Headlight state, keyboard orbit, reset and pointer movement')
    for (const i of [0, 1, 2, 3, 4]) {
      if (i) await jump(i)
      await snap(['tour', 'profile', 'wheel', 'door', 'cabin'][i])
    }
    await jump(2)
    await jump(0)
    passed('3D hero chapter navigation both ways, resize, orbit drag, door and cabin')
    await click('.skip')
    await loc('.showroom .ready').waitFor()
    await pause(600)
    assert(page.url().endsWith('#showroom'))
    await snap('showroom')
    await page.goBack()
    await pause(950)
    assert(await page.evaluate(() => window.scrollY < 100))
    await click('.hero-actions .primary')
    await pause(1200)
    passed('skip, history and showroom CTA')
    const show = '.showroom '
    const ready = async () => {
      await loc(show + '.ready').waitFor()
      await pause(380)
    }
    await click('.savefilter')
    assert.equal(await loc('.model-list button').count(), 0)
    await loc('.filterbar button').nth(2).click()
    await ready()
    assert.equal(await loc('#inquiry-vehicle').inputValue(), 'saloon')
    await click('.stage-top button')
    await click('.filterbar button:first-child')
    await loc('.model-list button').nth(2).click()
    await ready()
    await click('.stage-top button')
    await click('.savefilter')
    await ready()
    await click('.stage-top button')
    assert.equal(await loc('.model-list button').count(), 1)
    assert.equal(await loc('.model-details h3').innerText(), 'Grand Touring')
    await page.reload()
    await scroll('#showroom')
    await click('.savefilter')
    assert.equal(await loc('.model-list button').count(), 1)
    await ready()
    passed('empty filter, category, direct selection, removal, persistence')
    await click('.stage-top button')
    await click('.filterbar button:first-child')
    await click('.model-list button:first-child')
    await ready()
    await click('.model-details .text-button')
    const range = loc('.range-label input')
    await range.focus()
    await range.press('ArrowRight')
    const before = await range.inputValue()
    const box = await loc('.orbit-stage').boundingBox()
    await page.mouse.move(box.x + 50, box.y + 100)
    await page.mouse.down()
    await page.mouse.move(box.x + box.width - 22, box.y + 110, { steps: 5 })
    await page.mouse.up()
    assert.notEqual(await range.inputValue(), before)
    await click('.swatches button:last-child')
    await click('.controls .text-button:first-of-type')
    await pause(1200)
    await snap('showroom-door')
    await loc('.controls .text-button').nth(1).click()
    await snap('showroom-interior')
    await loc('.controls .text-button').nth(1).click()
    await click('.model-details .outline')
    await loc('dialog .ready').waitFor()
    await page.goBack()
    await loc('dialog').waitFor({ state: 'detached' })
    await click('.model-details .outline')
    await loc('dialog .ready').waitFor()
    assert.equal(await loc('dialog .swatches button:last-child').getAttribute('aria-pressed'), 'true')
    await snap('detail')
    await page.keyboard.press('Escape')
    await loc('dialog').waitFor({ state: 'detached' })
    assert(await loc('.model-details .outline').evaluate((e) => document.activeElement === e))
    passed('pointer, range, finish, door, cabin, dialog Escape and focus')
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await pause(500)
    await scroll('#compare')
    await loc('.compare-picks button').nth(1).click()
    assert.equal(await loc('.compare-table article').count(), 2)
    await loc('.compare-picks button').nth(2).click()
    await snap('comparison')
    await loc('.compare-picks button').nth(0).click()
    assert.equal(await loc('.compare-table article').count(), 2)
    await click('.compare-table article:last-child button')
    await pause(250)
    assert.equal(await loc('#inquiry-vehicle').inputValue(), 'suv')
    await scroll('#details')
    for (const i of [1, 2, 0]) {
      await loc('.hotspot').nth(i).press('Enter')
      assert.equal(await loc('.editorial-buttons button').nth(i).getAttribute('aria-pressed'), 'true')
    }
    await loc('.editorial-buttons button').nth(1).click()
    await snap('editorial')
    passed('compare add and remove, handoff and keyboard hotspots')
    await scroll('#concierge')
    await loc('.concierge select').selectOption('6')
    await click('.concierge .primary')
    assert.equal(await loc('.match-result').innerText(), copy.en.noMatch)
    await loc('.concierge select').selectOption('3')
    await loc('.choices button').nth(1).click()
    await click('.concierge .primary')
    await snap('concierge')
    await click('.match-result button')
    await pause(250)
    assert.equal(await loc('#inquiry-vehicle').inputValue(), 'saloon')
    const fill = (k, v) => loc('#inquiry-' + k).fill(v)
    const submit = () => click('.booking-form .primary')
    await submit()
    assert.equal(await loc('#form-error').innerText(), copy.en.startError)
    await fill('start', '2030-01-03T11:00')
    await fill('end', '2030-01-02T13:00')
    await submit()
    assert.equal(await loc('#form-error').innerText(), copy.en.dateError)
    await fill('end', '2030-01-04T13:00')
    await submit()
    assert.equal(await loc('#form-error').innerText(), copy.en.locationError)
    await fill('pickup', 'Rīga')
    await click('.same')
    assert.equal(await loc('#inquiry-dropoff').inputValue(), 'Rīga')
    await fill('pickup', 'Rīga LV')
    assert.equal(await loc('#inquiry-dropoff').inputValue(), 'Rīga LV')
    await click('.same')
    await fill('pickup', 'Rīga')
    await fill('dropoff', 'Jūrmala')
    await loc('textarea').fill('GT')
    await scroll('#booking')
    await snap('booking')
    await submit()
    const summary = await loc('.summary pre').innerText()
    assert(
      summary.includes('Executive') && summary.includes('Estimated days: 2') && summary.includes('11:00'),
    )
    await snap('summary')
    await page.context().grantPermissions(['clipboard-write', 'clipboard-read'])
    await click('.summary button')
    assert.equal(await page.evaluate(() => navigator.clipboard.readText()), copy.en.summary + '\n' + summary)
    await language('ru')
    assert((await loc('.summary h3').innerText()).includes(copy.ru.summary))
    await loc('#inquiry-vehicle').selectOption('coupe')
    assert.equal(await loc('.summary').count(), 0)
    for (const s of ['#showroom', '#compare', '#details', '#concierge', '#booking', '.faq', 'footer']) {
      await scroll(s)
      for (const l of ['en', 'lv', 'ru']) {
        await language(l)
        await fits()
      }
    }
    await click('details:first-child summary')
    assert(await loc('details[open]').count())
    passed('concierge, date order, missing location, localized summary, clipboard, reset, every section, FAQ')
    await scroll('#showroom')
    await ready()
    await loc('.showroom canvas').evaluate((e) =>
      e.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext(),
    )
    await page.getByText(copy.ru.still).waitFor()
    await snap('context-fallback')
    passed('context loss fallback')
  }
  console.log('errors', errors)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
