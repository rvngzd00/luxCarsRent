import test from 'node:test'
import assert from 'node:assert/strict'
import { vehicles, business, matchVehicles, duration, validateInquiry } from '../src/data/vehicles.js'
import { copy } from '../src/locales/copy.js'
import { sceneAt } from '../src/scenes/car.js'
test('no unverified business fields are promoted', () => {
  assert.equal(business.confirmedFleet.length, 0)
  assert(vehicles.every((v) => v.status === 'concept' && v.rate === null))
})
test('date validation', () => {
  assert.equal(duration('2027-01-01T10:00', '2027-01-02T11:00'), 2)
  assert.equal(duration('2027-01-02', '2027-01-01'), null)
  assert.equal(
    validateInquiry(
      { vehicle: 'coupe', start: '2027-01-01', end: '2027-01-02', pickup: 'Riga', dropoff: 'Riga' },
      0,
    ),
    null,
  )
  assert.equal(
    validateInquiry(
      { vehicle: 'coupe', start: '2027-01-02', end: '2027-01-01', pickup: 'Riga', dropoff: 'Riga' },
      0,
    ),
    'dateError',
  )
})
test('matchmaker filters seats and sorts intent', () => {
  assert.equal(matchVehicles(5, 'group')[0].id, 'suv')
  assert.equal(matchVehicles(6, 'group').length, 0)
  assert.equal(matchVehicles(2, 'business')[0].id, 'saloon')
})
test('locale parity', () => {
  for (const l of ['lv', 'ru']) assert.deepEqual(Object.keys(copy[l]).sort(), Object.keys(copy.en).sort())
  for (const l of Object.values(copy)) assert.equal(l.hero.length, 5)
})
test('cinematic door moves only after detail stage', () => {
  assert.equal(sceneAt(0).door, 0)
  assert.equal(sceneAt(0.5).door, 0)
  assert(sceneAt(0.75).door > 0)
  assert.equal(sceneAt(1).door, 1.04)
})
import { approved, instant, toggleId, normalizeIds, examples } from '../src/data/vehicles.js'
import { chapter, stops, tourPose, wrapYaw } from '../src/scenes/journey.js'
import { readFileSync, existsSync } from 'node:fs'
test('source gate excludes incomplete approvals and does not fall back to examples for provided records', () => {
  const candidate = {
    id: 'fixture',
    displayName: 'test',
    status: 'verified',
    technical: { seats: 4, intent: 'group' },
    verification: { source: 'fixture', license: 'test only', ownerApproved: true, verifiedAt: '2026-01-02' },
  }
  assert(approved(candidate))
  for (const key of Object.keys(candidate.verification)) {
    const bad = { ...candidate, verification: { ...candidate.verification, [key]: null } }
    assert(!approved(bad))
    assert.deepEqual(matchVehicles(1, 'weekend', [bad]), [])
  }
  assert.deepEqual(matchVehicles(3, 'group', [candidate]), [candidate])
  assert.deepEqual(matchVehicles(0, 'weekend'), [])
  for (const v of vehicles) {
    assert(!approved(v))
    assert(examples[v.id])
    for (const k of ['model', 'trim', 'year', 'technical', 'color', 'policy', 'rate'])
      assert.equal(v[k], null)
  }
})
test('Riga dates are independent of host timezone, including DST gaps and folds', () => {
  assert.equal(instant('2027-01-03T11:00'), Date.parse('2027-01-03T09:00Z'))
  assert.equal(instant('2027-07-03T11:00'), Date.parse('2027-07-03T08:00Z'))
  for (const d of ['2027-03-28T03:30', '2027-10-31T03:30', '2027-02-29', 'bad'])
    assert(Number.isNaN(instant(d)))
  assert.equal(duration('2027-10-30T12:00', '2027-10-31T12:00'), 2)
  const v = {
    vehicle: 'coupe',
    start: '2027-01-01T10:00',
    end: '2027-01-02T10:00',
    pickup: ' ',
    dropoff: 'Riga',
  }
  assert.equal(validateInquiry(v, 0), 'locationError')
  assert.equal(validateInquiry(v, instant(v.start)), 'pastError')
  assert.equal(validateInquiry({ ...v, vehicle: 'unknown' }, 0), 'vehicleError')
})
test('comparison and favorites sanitize stored ids and toggle independently', () => {
  assert.deepEqual(normalizeIds(['coupe', 'coupe', false, 'test']), ['coupe'])
  assert.deepEqual(normalizeIds('coupe'), [])
  let current = []
  for (const v of vehicles) current = toggleId(current, v.id)
  assert.equal(current.length, 3)
  assert.equal(toggleId(current, 'suv').length, 2)
  assert.equal(current.length, 3)
})
test('chapter thresholds and the camera path support reverse traversal', () => {
  ;[0.16, 0.38, 0.6, 0.8].forEach((edge, i) => {
    assert.equal(chapter(edge - 0.0001), i)
    assert.equal(chapter(edge), i + 1)
  })
  stops.forEach((s, i) => assert.equal(chapter(s), i))
  for (let i = 100; i >= 0; i--) {
    const p = i / 100,
      pose = tourPose(p, 1.56)
    assert([...pose.position, ...pose.target, pose.fov].every(Number.isFinite))
    if (p <= 0.6) assert.equal(pose.door, 0)
    if (p >= 0.72) assert.equal(pose.door, 1.01)
  }
  assert(Math.abs(wrapYaw(20 * Math.PI + 1) - 1) < 1e-10)
})
test('every 3D study has a local still, author credit, rig and cockpit', () => {
  for (const v of vehicles) {
    assert(existsSync('public' + v.media.poster))
    const f = readFileSync('public' + v.media.src)
    const g = JSON.parse(f.toString('utf8', 20, 20 + f.readUInt32LE(12)))
    assert.equal(g.asset.extras.licenseUrl, v.media.license)
    assert.equal(g.asset.extras.title, v.media.title)
    assert.equal(g.nodes.filter((n) => n.name?.startsWith('Wheel_')).length, 4)
    assert(g.nodes.find((n) => n.name === 'DriverHinge').translation[0] > 0.7)
    assert(g.nodes.some((n) => n.name === 'Steering_Wheel'))
    assert(g.materials.some((m) => m.name.includes('Seat')))
    assert(g.materials.some((m) => m.name === 'Glass'))
  }
})
test('localized chapters, paints and keys are complete', () => {
  for (const t of Object.values(copy))
    for (const [k, s] of Object.entries(t)) {
      assert(s)
      if (Array.isArray(s)) {
        assert.equal(s.length, copy.en[k].length)
        assert(s.every(Boolean))
      }
    }
})
test('Each concept has its own complete set of stills and no claimed identity', () => {
  const seen = new Set()
  for (const { brand, generation, availability, sources, media } of vehicles) {
    assert.deepEqual([brand, generation, availability, sources], [null, null, null, []])
    for (const key of ['scenes', 'compact']) assert.equal(media[key].length, stops.length)
    for (const file of [
      ...media.scenes,
      ...media.compact,
      media.exterior,
      media.interior,
      media.inquiry,
      media.poster,
      media.detail,
      media.lamp,
      media.wheel,
    ]) {
      assert(!seen.has(file))
      seen.add(file)
      assert(file.startsWith('/images/' + media.title.toLowerCase().replaceAll(' ', '-')))
      assert.equal(readFileSync('public' + file).toString('ascii', 8, 12), 'WEBP')
    }
  }
})
test('Mobile and wide cameras remain finite across the full sequence', () => {
  for (const a of [0.46, 0.91, 1.3, 1.9, 3.8])
    for (let i = 0; i <= 200; i++) {
      const pose = tourPose(i / 200, a)
      assert(pose.fov > 0 && pose.fov < 180)
      assert(pose.position.every(Number.isFinite))
      assert(pose.door >= 0 && pose.door <= 1.01)
    }
})
test('No accidental contact or transaction surface in the demo', () => {
  const text = ['src/App.jsx', 'src/components/Booking.jsx'].map((f) => readFileSync(f, 'utf8')).join('')
  assert(!/(mailto:|tel:|type="email"|type="tel"|fetch\(|sendBeacon|<form[^>]+action=)/.test(text))
  assert.equal(business.contact.ownerConfirmed, false)
})
