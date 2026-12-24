import { readFile, readdir, stat } from 'node:fs/promises'
import { vehicles } from '../src/data/vehicles.js'
import assert from 'node:assert/strict'
const files = await readdir('public', { recursive: true })
const html = await readFile('dist/index.html', 'utf8')
const urls = new Set([...html.matchAll(/(?:src|href|content)="(\/[^"]+)"/g)].map((m) => m[1]))
for (const item of await readdir('dist/assets')) {
  const text = await readFile('dist/assets/' + item, 'utf8')
  for (const match of text.matchAll(/\/(?:fonts|images)\/[a-z0-9.-]+\.(?:webp|woff2)/g)) urls.add(match[0])
}
for (const v of vehicles) {
  for (const value of Object.values(v.media).flat()) if (value.startsWith('/')) urls.add(value)
}
for (const item of files)
  if ((await stat('public/' + item)).isFile())
    assert.deepEqual(await readFile('public/' + item), await readFile('dist/' + item))
for (const url of urls) {
  const statResult = await stat('dist' + url)
  const response = await fetch('http://127.0.0.1:4173' + url)
  assert.equal(response.status, 200)
  assert.equal((await response.arrayBuffer()).byteLength, statResult.size)
  console.log('PASS', url, statResult.size)
}
