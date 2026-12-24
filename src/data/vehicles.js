// Only approved business data may enter confirmedFleet. No model or price is asserted.
export const business = {
  name: 'LUXCARS.RENT',
  status: 'public listing found; operator confirmation pending',
  location: 'Riga, Latvia',
  contact: {
    phone: '+371 27 777 002',
    source: 'public business listing',
    ownerConfirmed: false,
    mapUrl:
      'https://www.google.com/maps/search/?api=1&query=LUXCARS.RENT&query_place_id=ChIJi74g2Xt6yAQRjySAkKo-CfM',
  },
  confirmedFleet: [],
}
export const modelSource = 'https://vinish.dev/free-3d-models/sports-cars'
export const license = 'https://creativecommons.org/licenses/by/4.0/'
export const paints = ['526d87', '455b50', 'c2b199', '793637']
// Example inputs are intentionally separate from verified technical and commercial fields.
export const examples = {
  coupe: { seats: 2, intent: 'weekend', category: 'sport', paint: paints[0] },
  saloon: { seats: 4, intent: 'business', category: 'comfort', paint: paints[1] },
  suv: { seats: 5, intent: 'group', category: 'space', paint: paints[2] },
}
function concept(id, displayName, title) {
  const slug = title.toLowerCase().replaceAll(' ', '-')
  return {
    id,
    displayName,
    status: 'concept',
    brand: null,
    model: null,
    generation: null,
    availability: null,
    sources: [],
    inquiry: '#booking',
    year: null,
    trim: null,
    color: null,
    media: {
      type: 'glb',
      exterior: '/images/' + slug + '-side.webp',
      interior: '/images/' + slug + '-cabin.webp',
      detail: '/images/' + slug + '-rear.webp',
      lamp: '/images/' + slug + '-lamp.webp',
      wheel: '/images/' + slug + '-wheel.webp',
      inquiry: '/images/' + slug + '-inquiry.webp',
      src: '/models/' + slug + '.glb',
      poster: '/images/' + slug + '-studio.webp',
      scenes: Array.from({ length: 5 }, (_, i) => '/images/' + slug + '-scene-' + i + '.webp'),
      compact: Array.from({ length: 5 }, (_, i) => '/images/' + slug + '-compact-' + i + '.webp'),
      source: modelSource + '#' + slug,
      license,
      title,
    },
    technical: null,
    rate: null,
    policy: null,
    verification: { source: null, verifiedAt: null, ownerApproved: false, license: null },
  }
}
export const vehicles = [
  concept('coupe', 'GT', 'V12 Grand Coupe'),
  concept('saloon', 'Executive', 'Super Saloon'),
  concept('suv', 'Grand Touring', 'Electric Sports Saloon'),
]
export const confirmedFleet = business.confirmedFleet
export function approved(v) {
  const a = v?.verification
  return (
    v?.status === 'verified' &&
    a?.ownerApproved === true &&
    [a.source, a.license, a.verifiedAt, v.id, v.displayName].every(
      (s) => typeof s === 'string' && s.trim(),
    ) &&
    Number.isFinite(Date.parse(a.verifiedAt))
  )
}
export function matchVehicles(people, intent, records = confirmedFleet) {
  const demo = records.length === 0
  const fields = (v) => (demo ? examples[v.id] : v.technical)
  if (!Number.isInteger(+people) || +people < 1) return []
  return (demo ? vehicles : records.filter(approved))
    .filter((v) => fields(v)?.seats >= +people)
    .sort(
      (a, b) =>
        Number(fields(b).intent === intent) - Number(fields(a).intent === intent) ||
        fields(a).seats - fields(b).seats,
    )
}
export function normalizeIds(ids) {
  return Array.isArray(ids) ? [...new Set(ids)].filter((id) => vehicles.some((v) => v.id === id)) : []
}
export function toggleId(ids, id) {
  return normalizeIds(ids.includes(id) ? ids.filter((i) => i !== id) : [...ids, id])
}
export const timeZone = 'Europe/Riga'
const clock = new Intl.DateTimeFormat('sv-SE', {
  timeZone,
  dateStyle: 'short',
  timeStyle: 'short',
  hourCycle: 'h23',
})
// Resolve a wall time by sampling the zone offsets on either side of a possible transition.
// Reject both nonexistent and repeated times instead of silently shifting the request.
export function instant(input) {
  if (!/^\d{4}-\d\d-\d\d(T\d\d:\d\d)?$/.test(input)) return NaN
  const wall = input.length === 10 ? input + 'T00:00' : input
  const utc = Date.parse(wall + 'Z')
  if (!Number.isFinite(utc)) return NaN
  const toWall = (ms) => clock.format(ms).replace(' ', 'T')
  const guesses = new Set([-86400000, 86400000].map((d) => utc * 2 + d - Date.parse(toWall(utc + d) + 'Z')))
  const matches = [...guesses].filter((ms) => Number.isFinite(ms) && toWall(ms) === wall)
  return matches.length === 1 ? matches[0] : NaN
}
export function duration(start, end) {
  const elapsed = instant(end) - instant(start)
  return elapsed > 0 ? Math.ceil(elapsed / 86400000) : null
}
export function validateInquiry(v, now = Date.now()) {
  if (!vehicles.some((x) => x.id === v.vehicle)) return 'vehicleError'
  if (!Number.isFinite(instant(v.start))) return 'startError'
  if (!Number.isFinite(instant(v.end))) return 'endError'
  if (!duration(v.start, v.end)) return 'dateError'
  if (instant(v.start) <= now) return 'pastError'
  if (!v.pickup?.trim() || !v.dropoff?.trim()) return 'locationError'
  return null
}
