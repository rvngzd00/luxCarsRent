import { chromium } from 'playwright'
import { readFile, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] })
const page = await browser.newPage({ viewport: { width: 768, height: 1024 } })
const errors = []
page.on('pageerror', (e) => errors.push(String(e)))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
})
try {
  await page.goto('http://127.0.0.1:5173/')
  await page.waitForSelector('h1')
  await page.waitForTimeout(600)
  await page.screenshot({ path: 'docs/private-garage/screenshots/tablet-lv.png' })
  const path = 'src/styles/main.css',
    css = await readFile(path, 'utf8')
  const marker = '\n:root { --lux-refresh-test: updated; }\n'
  await page.evaluate(() => (window.initialView = document.querySelector('.hero-scroll')))
  try {
    await writeFile(path, css + marker)
    await page.waitForFunction(
      () =>
        getComputedStyle(document.documentElement).getPropertyValue('--lux-refresh-test').trim() ===
        'updated',
    )
    assert(await page.evaluate(() => window.initialView === document.querySelector('.hero-scroll')))
  } finally {
    const current = await readFile(path, 'utf8')
    if (current.endsWith(marker)) await writeFile(path, current.slice(0, -marker.length))
  }
  await page.waitForFunction(
    () => !getComputedStyle(document.documentElement).getPropertyValue('--lux-refresh-test'),
  )
  console.log('PASS CSS hot replacement, same hero node, temporary marker removed')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.route('**/v12-grand-coupe.glb', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1300))
    await route.continue()
  })
  await page.click('.skip')
  await page.waitForSelector('.showroom .vehicle-visual span:not(:empty)')
  await page.locator('.model-list button').nth(1).click()
  await page.locator('.model-list button').nth(2).click()
  await page.locator('.showroom .ready').waitFor()
  await page.waitForTimeout(1700)
  assert.equal(await page.locator('#inquiry-vehicle').inputValue(), 'suv')
  assert(
    (await page.locator('.showroom .ready').getAttribute('data-source')).includes('electric-sports-saloon'),
  )
  console.log('PASS slow asset, rapid changes, latest selection')
  await page.route('**/super-saloon.glb', (r) => r.fulfill({ status: 200, body: 'invalid glb' }))
  await page.locator('.model-list button').nth(1).click()
  await page.locator('.showroom').getByText('Statisks skats', { exact: false }).waitFor()
  assert(await page.locator('.model-details .primary').isEnabled())
  console.log('PASS corrupt model fallback, errors', errors)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
