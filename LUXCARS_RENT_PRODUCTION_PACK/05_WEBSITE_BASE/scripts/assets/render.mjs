// Run against the local Vite server. Every still is rendered from the same GLB as its interactive view.
import { chromium } from 'playwright'
import sharp from 'sharp'
import { vehicles, examples } from '../../src/data/vehicles.js'
import { stops } from '../../src/scenes/journey.js'
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage()
  await page.route('**/studio-render', (r) =>
    r.fulfill({
      contentType: 'text/html',
      body: '<style>body{margin:0}canvas{display:block;width:100vw;height:100vh}</style><canvas></canvas>',
    }),
  )
  await page.goto('http://127.0.0.1:5173/studio-render')
  page.on('console', (m) => {
    if (m.type() === 'error') console.error(m.text())
  })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  for (const garage of process.env.STUDIO_ONLY ? [false] : [true, false]) {
    await page.evaluate(async (useSet) => {
      window.studio?.destroy()
      const { createStudio } = await import('/src/scenes/studio.js')
      window.studio = createStudio(document.querySelector('canvas'), useSet)
    }, garage)
    for (const v of vehicles) {
      if (process.argv[2] && process.argv[2] !== v.id) continue
      const paint = examples[v.id].paint
      await page.evaluate(
        async ({ src, paint }) => {
          studio.update({ paint, yaw: 0.92 })
          await studio.load(src, new AbortController().signal)
        },
        { src: v.media.src, paint },
      )
      async function still(dest, width, height, params) {
        await page.setViewportSize({ width, height })
        await page.evaluate(
          async (obj) => {
            studio.update(obj)
            await new Promise((resolve) =>
              requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(resolve))),
            )
          },
          { paint, yaw: 0.92, ...params },
        )
        const png = await page.screenshot({ omitBackground: true })
        await sharp(png)
          .webp({ quality: 89 })
          .toFile('public' + dest)
        console.log(dest)
      }
      if (garage) {
        await still(v.media.lamp, 950, 540, { shot: [1.7, 1.04, 3.54, 0.64, 0.675, 2, 18] })
        await still(v.media.wheel, 950, 540, { shot: [3.02, 0.68, 2.52, 0.88, 0.4, 1.46, 22] })
        if (process.env.EXTRAS) continue
        for (const [i, current] of stops.entries()) {
          await still(v.media.scenes[i], i ? 1280 : 1728, i ? 720 : 972, { tour: { current } })
          await still(v.media.compact[i], 850, 900, { tour: { current } })
        }
        await still(v.media.detail, 1000, 1130, { shot: [-3.65, 1.37, -4.75, -0.31, 0.84, -1.62, 31] })
      } else {
        await still(v.media.inquiry, 960, 470, { yaw: -2.29 })
        if (process.env.EXTRAS) continue
        await still(v.media.poster, 1280, 600, {})
        await still(v.media.exterior, 900, 326, { yaw: Math.PI / 2 })
        await still(v.media.interior, 1080, 620, { cabin: true })
      }
    }
  }
} finally {
  await browser.close()
}
