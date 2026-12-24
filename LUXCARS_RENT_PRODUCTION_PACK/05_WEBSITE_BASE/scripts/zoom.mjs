import { chromium } from 'playwright'
import { mkdtemp, writeFile, mkdir, rm } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import assert from 'node:assert/strict'
// Browser-native default zoom for an isolated, disposable Playwright profile.
const dir = await mkdtemp(path.join(os.tmpdir(), 'lux-zoom-'))
await mkdir(path.join(dir, 'Default'))
await writeFile(
  path.join(dir, 'Default', 'Preferences'),
  JSON.stringify({ partition: { default_zoom_level: { x: Math.log(2) / Math.log(1.2) } } }),
)
const ctx = await chromium.launchPersistentContext(dir, {
  channel: 'chromium',
  viewport: null,
  args: ['--window-size=1440,900', '--force-device-scale-factor=1'],
})
try {
  const p = ctx.pages()[0]
  await p.goto('http://127.0.0.1:4173/')
  await p.waitForSelector('h1')
  await p.waitForTimeout(600)
  const metrics = () =>
    p.evaluate(() => [innerWidth, document.documentElement.scrollWidth, devicePixelRatio, outerWidth])
  console.log(await metrics())
  const [w, d, r] = await metrics()
  assert.equal(r, 2)
  assert.equal(d, w)
  const cdp = await ctx.newCDPSession(p)
  const capture = async (name) =>
    writeFile(
      'docs/private-garage/screenshots/zoom-200' + name + '.png',
      Buffer.from(
        (await cdp.send('Page.captureScreenshot', { format: 'png', fromSurface: true })).data,
        'base64',
      ),
    )
  await capture('')
  await p.locator('.header-cta').press('Enter')
  await p.waitForTimeout(1400)
  console.log(p.url(), await p.locator('#booking').boundingBox())
  assert(p.url().endsWith('#booking'))
  await p
    .locator('#inquiry-vehicle')
    .evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }))
  assert.equal((await metrics())[1], w)
  await capture('-inquiry')
  console.log('PASS 200% zoom')
} finally {
  await ctx.close()
  await rm(dir, { recursive: true, force: true })
}
