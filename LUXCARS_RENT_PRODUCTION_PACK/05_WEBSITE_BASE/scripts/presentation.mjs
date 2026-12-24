import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const dir = 'docs/private-garage/screenshots/'
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] })
try {
  const p = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  const issues = []
  p.on('pageerror', (e) => issues.push(e.message))
  p.on('response', (r) => {
    if (r.status() >= 400) issues.push(r.url())
  })
  await p.goto(process.env.QA_URL || 'http://127.0.0.1:4173/')
  await p.waitForSelector('.hero-stage .ready')
  const snap = async (name, fullPage = false) => {
    await p.evaluate(() => document.fonts.ready)
    await p.waitForTimeout(500)
    await p.screenshot({ path: dir + name + '.png', fullPage })
  }
  await snap('serif')
  const style = await p.addStyleTag({
    content: '.hero-copy h1 em{font-family:inherit;font-weight:450;font-style:normal}',
  })
  await snap('sans')
  await style.evaluate((el) => el.remove())
  for (const id of ['showroom', 'details', 'concierge', 'booking', 'experience']) {
    await p.locator('#' + id).evaluate((el) => el.scrollIntoView())
    if (id === 'showroom') await p.waitForSelector('.showroom .ready')
    await p.waitForTimeout(400)
  }
  await p.evaluate(() => window.scrollTo(0, 0))
  await p.evaluate(async () => Promise.all(Array.from(document.images, (img) => img.decode())))
  await snap('full-desktop', true)
  for (const [w, h] of [
    [768, 1024],
    [390, 844],
    [320, 720],
    [720, 450],
    [1440, 900],
  ]) {
    await p.setViewportSize({ width: w, height: h })
    await p.locator('.language select').selectOption('ru')
    await p.evaluate(() => window.scrollTo(0, 0))
    for (let i of [0, 1, 2, 3, 4, 0]) {
      await p.locator('.stage-nav button').nth(i).click()
      const over = await p.evaluate(() =>
        Array.from(
          document.querySelectorAll(
            'h1,h1 em,.hero-tools,.hero-bottom,.hero-copy,.stage-nav button,.showroom-grid',
          ),
        )
          .filter((el) => el.scrollWidth > el.clientWidth + 1)
          .map((el) => el.outerHTML.slice(0, 110)),
      )
      assert.deepEqual(over, [], JSON.stringify({ w, i, over }))
      if (i === 3 || i === 4 || (i === 0 && w === 768)) await snap('manual-' + w + '-' + i)
    }
    console.log('PASS RU manual stages', w)
  }
  for (const i of [1, 2, 0]) {
    const pick = p.locator('.model-list button').nth(i)
    await pick.click()
    await p.waitForSelector('.showroom .ready')
    const source = await p.locator('.showroom .ready').getAttribute('data-source')
    await p.locator('.wordmark').first().click()
    await p.waitForSelector('.hero-stage .ready')
    assert.equal(await p.locator('.hero-stage .ready').getAttribute('data-source'), source)
    await snap('selected-' + i)
    console.log('PASS shared selection', source)
  }
  assert.deepEqual(issues, [])
} finally {
  await browser.close()
}
