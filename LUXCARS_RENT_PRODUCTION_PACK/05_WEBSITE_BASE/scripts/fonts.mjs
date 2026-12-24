import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch()
const p = await browser.newPage()
try {
  const session = await p.context().newCDPSession(p)
  await p.goto('http://127.0.0.1:4173/')
  await p.waitForSelector('h1')
  await session.send('DOM.enable')
  await session.send('CSS.enable')
  for (const family of ['Manrope', 'Source Serif 4'])
    for (const sample of ['āčēģīķļņšūžĀČĒĢĪĶĻŅŠŪŽ', 'Съешь ещё этих мягких французских булок да выпей чаю']) {
      await p.evaluate(
        async ([text, family]) => {
          const span = document.createElement('span')
          span.textContent = text
          span.id = 'probe'
          document.body.prepend(span)
          span.style.font = (family === 'Manrope' ? '' : 'italic ') + '450 20px "' + family + ' Variable"'
          await document.fonts.load(span.style.font, text)
          await document.fonts.ready
        },
        [sample, family],
      )
      const { root } = await session.send('DOM.getDocument')
      const { nodeId } = await session.send('DOM.querySelector', { nodeId: root.nodeId, selector: '#probe' })
      const { fonts } = await session.send('CSS.getPlatformFontsForNode', { nodeId })
      console.log(sample, fonts)
      assert(fonts.length && fonts.every((f) => f.isCustomFont && f.familyName.includes(family)))
      await p.evaluate(() => document.getElementById('probe').remove())
    }
} finally {
  await browser.close()
}
