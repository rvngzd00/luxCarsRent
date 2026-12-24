import { chromium, webkit } from 'playwright'
import { copy } from '../src/locales/copy.js'
import assert from 'node:assert/strict'
const url = process.env.QA_URL || 'http://127.0.0.1:4173/'
const engine = process.env.ENGINE || 'chromium'
const browser = await { chromium, webkit }[engine].launch(
    engine === 'chromium' ? { args: ['--enable-unsafe-swiftshader'] } : {},
  ),
  errors = []
const page = await browser.newPage({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
  deviceScaleFactor: 1,
  reducedMotion: 'reduce',
})
page.setDefaultTimeout(12000)
const loc = (s) => page.locator(s)
const snap = async (n) => {
  await page.waitForTimeout(300)
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await page.screenshot({ path: 'docs/private-garage/screenshots/mobile-' + engine + '-' + n + '.png' })
}
page.on('pageerror', (e) => errors.push(String(e)))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
})
const tap = async (s) => loc(s).first().tap()
const pass = (s) => console.log('PASS', s)
try {
  await page.goto(url)
  await page.waitForSelector('h1')
  await page.evaluate(() => document.fonts.ready)
  await loc('.hero-stage .ready, .hero-stage span:not(:empty)').waitFor()
  await snap('lv')
  assert.equal(await loc('.hero-sticky').evaluate((el) => getComputedStyle(el).position), 'relative')
  await loc('.stage-nav button').nth(3).tap()
  assert.equal(await loc('h1').innerText(), copy.lv.hero[3])
  await tap('.mobile-menu')
  await snap('menu')
  await page.keyboard.press('Escape')
  assert.equal(await loc('.mobile-menu').getAttribute('aria-expanded'), 'false')
  await tap('.mobile-menu')
  await tap('#primary a[href="#showroom"]')
  await loc('.showroom .vehicle-visual.ready, .showroom .vehicle-visual span:not(:empty)').waitFor()
  if (engine === 'chromium') {
    await loc('.showroom .ready').waitFor()
    await tap('.swatches button:nth-of-type(3)')
    await tap('.controls .text-button')
    await snap('door')
    const box = await loc('.orbit-stage').boundingBox(),
      cdp = await page.context().newCDPSession(page)
    for (const [type, dx] of [
      ['touchStart', 0],
      ['touchMove', 80],
      ['touchMove', 150],
      ['touchEnd', 0],
    ])
      await cdp.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: type === 'touchEnd' ? [] : [{ x: box.x + 60 + dx, y: box.y + 55 }],
      })
    assert(Number(await loc('.range-label input').inputValue()) < 0)
    pass('touch orbit wrap, paint and door')
  }
  await snap('showroom')
  await loc('#showroom').evaluate((e) => e.scrollIntoView())
  await snap('fleet')
  await tap('.model-details .outline')
  await snap('dialog')
  await tap('dialog .primary')
  await page.waitForTimeout(450)
  assert.equal(await loc('dialog').count(), 0)
  assert.equal(await loc('#inquiry-vehicle').inputValue(), 'coupe')
  await loc('.language select').selectOption('ru')
  await snap('booking')
  await tap('.booking-form .primary')
  await loc('#form-error').waitFor()
  await tap('.mobile-menu')
  await tap('#primary a[href="#experience"]')
  await page.evaluate(() => window.scrollTo(0, 0))
  await snap('ru')
  await tap('.header-cta')
  assert(page.url().endsWith('#booking'))
  pass('reduced mode, chapters, menu Escape, detail handoff, RU invalid form, calendar')
  if (engine === 'chromium') {
    const p = await browser.newPage({ viewport: { width: 1440, height: 900 } })
    await p.addInitScript(() => {
      HTMLCanvasElement.prototype.getContext = () => null
    })
    await p.goto(url)
    await p.getByText(copy.lv.still).waitFor()
    assert(await p.locator('.hero-stage .vehicle-visual img').isVisible())
    await p.emulateMedia({ reducedMotion: 'reduce' })
    for (const i of [1, 2, 3, 4, 0]) {
      await p.locator('.stage-nav button').nth(i).click()
      await p.locator('.hero-stage img').evaluate((img) => img.decode())
      assert((await p.locator('.hero-stage img').getAttribute('src')).endsWith('-scene-' + i + '.webp'))
    }
    await p.waitForTimeout(500)
    await p.screenshot({ path: 'docs/private-garage/screenshots/hero-fallback.png' })
    await p.click('.skip')
    await p.locator('.showroom').getByText(copy.lv.still).waitFor()
    assert(await p.locator('.showroom .range-label input').isDisabled())
    await p.click('.model-details .primary')
    await p.waitForTimeout(1300)
    assert((await p.locator('#booking').boundingBox()).y < 105)
    pass('no WebGL, controls disabled, inquiry reachable')
  }
  console.log('errors', errors)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
