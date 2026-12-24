import sharp from 'sharp'
import { writeFile } from 'node:fs/promises'

const source = 'public/favicon.svg'
const render = (size) => sharp(source).resize(size, size).png().toBuffer()
const sizes = [16, 32, 180, 192, 512]
const pngs = new Map(await Promise.all(sizes.map(async (size) => [size, await render(size)])))

await Promise.all([
  writeFile('public/favicon-32.png', pngs.get(32)),
  writeFile('public/apple-touch-icon.png', pngs.get(180)),
  writeFile('public/icon-192.png', pngs.get(192)),
  writeFile('public/icon-512.png', pngs.get(512)),
])

const faviconSizes = [16, 32]
const header = Buffer.alloc(6 + faviconSizes.length * 16)
header.writeUInt16LE(0, 0)
header.writeUInt16LE(1, 2)
header.writeUInt16LE(faviconSizes.length, 4)
let offset = header.length
for (const [index, size] of faviconSizes.entries()) {
  const entry = 6 + index * 16
  const png = pngs.get(size)
  header.writeUInt8(size, entry)
  header.writeUInt8(size, entry + 1)
  header.writeUInt8(0, entry + 2)
  header.writeUInt8(0, entry + 3)
  header.writeUInt16LE(1, entry + 4)
  header.writeUInt16LE(32, entry + 6)
  header.writeUInt32LE(png.length, entry + 8)
  header.writeUInt32LE(offset, entry + 12)
  offset += png.length
}
await writeFile('public/favicon.ico', Buffer.concat([header, ...faviconSizes.map((size) => pngs.get(size))]))
console.log('Generated SVG-derived PNG icons and 16/32px ICO entries.')
