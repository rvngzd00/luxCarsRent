const { chromium } = require('playwright')
;(async () => {
  const browser = await chromium.launch()
  const p = await browser.newPage({ reducedMotion: 'reduce' })
  await p.goto(process.env.QA_URL || 'http://127.0.0.1:4173/')
  await p.waitForSelector('h1')
  await p.addScriptTag({ path: require.resolve('axe-core/axe.min.js') })
  for (let width of [1440, 320]) {
    await p.setViewportSize({ width, height: 900 })
    await p.waitForTimeout(500)
    let out = await p.evaluate(async () => {
      let a = await axe.run(document, {
        runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
      })
      return a.violations.map((v) => [v.id, v.nodes.map((n) => [n.target, n.failureSummary])])
    })
    console.log(width, JSON.stringify(out))
    if (out.length) process.exitCode = 1
  }
  await browser.close()
})().catch((e) => {
  console.error(e)
  process.exit(1)
})
