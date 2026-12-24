// Adapt the three cited vinish.dev meshes only. Keep the original buffers and CC BY metadata.
import fs from 'node:fs'
const assets = [
  ['v12-grand-coupe', -0.65, 0.77],
  ['super-saloon', -0.23, 0.88],
  ['electric-sports-saloon', -0.17, 0.95],
]
for (const [id, rear, front] of assets) {
  const file = fs.readFileSync('../04_PRODUCTION_ASSETS/models/vinish/' + id + '.glb')
  const offset = 28 + file.readUInt32LE(12),
    g = JSON.parse(file.toString('utf8', 20, offset - 8))
  const extra = []
  // Clip the shared side lining at both jamb planes, interpolating normals and UVs.
  function appendAttribute(data, size, type, componentType = 5126) {
    const bytes = Buffer.from(data.buffer)
    const bufferView =
      g.bufferViews.push({
        buffer: 0,
        target: type === 'SCALAR' ? 34963 : 34962,
        byteOffset: file.length - offset + extra.reduce((n, a) => n + a.length, 0),
        byteLength: bytes.length,
      }) - 1
    extra.push(bytes)
    const acc = { bufferView, componentType, count: data.length / size, type }
    if (size === 3) {
      const columns = [0, 1, 2].map((k) => data.filter((_, i) => i % 3 === k))
      acc.min = columns.map((a) => Math.min(...a))
      acc.max = columns.map((a) => Math.max(...a))
    }
    return g.accessors.push(acc) - 1
  }
  const body = g.meshes[0],
    door = { name: 'DriverPanel', primitives: [] }
  const hinge = [0.862, 0, front - 0.058]
  const read = (i) => {
    const a = g.accessors[i],
      v = g.bufferViews[a.bufferView],
      base = offset + v.byteOffset + (a.byteOffset || 0)
    if (a.type === 'VEC3')
      return Array.from({ length: a.count }, (_, i) =>
        [0, 1, 2].map((k) => file.readFloatLE(base + i * (v.byteStride || 12) + k * 4)),
      )
    const T = a.componentType === 5123 ? Uint16Array : Uint32Array
    return new T(file.buffer, file.byteOffset + base, a.count)
  }
  for (const p of body.primitives) {
    const name = g.materials[p.material].name
    if (!/Paint|Gap|Seal|Piano|Glass|Chrome|Lamp_Amber|Mirror|Skin|Speaker|Carbon|Trim|Wood|Steel/.test(name))
      continue
    const verts = read(p.attributes.POSITION),
      ix = read(p.indices)
    // Connected components distinguish individual panels even within a shared paint primitive.
    const parents = verts.map((_, i) => i)
    const root = (i) => (parents[i] === i ? i : (parents[i] = root(parents[i])))
    for (let i = 0; i < ix.length; i += 3) for (let k = 1; k <= 2; k++) parents[root(ix[i + k])] = root(ix[i])
    const limits = {}
    verts.forEach(([x, y, z], i) => {
      const b = (limits[root(i)] ??= [Infinity, Infinity, Infinity, -Infinity])
      b[0] = Math.min(b[0], x)
      b[1] = Math.min(b[1], y)
      b[2] = Math.min(b[2], z)
      b[3] = Math.max(b[3], z)
    })
    const fixed = [],
      moving = []
    if (name === 'Skin') {
      const attrs = Object.entries(p.attributes)
      const channels = attrs.map(([, i]) => {
        const a = g.accessors[i],
          b = g.bufferViews[a.bufferView],
          n = Number(a.type.slice(-1))
        return {
          n,
          at: (index) =>
            Array.from({ length: n }, (_, k) =>
              file.readFloatLE(
                offset + b.byteOffset + (a.byteOffset || 0) + index * (b.byteStride || n * 4) + k * 4,
              ),
            ),
        }
      })
      const points = verts.map((_, i) => channels.flatMap((c) => c.at(i)))
      const emit = (poly, list) => {
        for (let k = 2; k < poly.length; k++) list.push(poly[0], poly[k - 1], poly[k])
      }
      const planes = [
        ([x]) => x - 0.565,
        ([x, y, z]) => z - rear - 0.009,
        ([x, y, z]) => front - 0.08 - z,
        ([x, y, z]) => front - 0.08 - z - 1.86 * (y - 0.88),
        ([x, y]) => 1.245 - y,
      ]
      for (let i = 0; i < ix.length; i += 3) {
        let poly = Array.from(ix.subarray(i, i + 3))
        for (const dist of planes) {
          const inside = [],
            outside = []
          poly.forEach((v, k) => {
            const w = poly[(k + 1) % poly.length],
              a = dist(points[v]),
              b = dist(points[w])
            ;(a >= 0 ? inside : outside).push(v)
            if (a >= 0 !== b >= 0) {
              const next = points.push(points[v].map((x, j) => x + ((points[w][j] - x) * a) / (a - b))) - 1
              inside.push(next)
              outside.push(next)
            }
          })
          emit(outside, fixed)
          poly = inside
          if (!poly.length) break
        }
        emit(poly, moving)
      }
      let start = 0
      attrs.forEach(([key, i], k) => {
        const n = channels[k].n
        if (key === 'NORMAL' || key === 'TANGENT')
          for (const pt of points) {
            const len = Math.hypot(...pt.slice(start, start + 3))
            for (let i = 0; i < 3; i++) pt[start + i] = len ? pt[start + i] / len : Number(i === 0)
            if (key === 'TANGENT') pt[start + 3] = pt[start + 3] < 0 ? -1 : 1
          }
        p.attributes[key] = appendAttribute(
          new Float32Array(points.flatMap((a) => a.slice(start, start + n))),
          n,
          g.accessors[i].type,
        )
        start += n
      })
      p.indices = appendAttribute(new Uint32Array(fixed), 1, 'SCALAR', 5125)
      door.primitives.push({ ...p, indices: appendAttribute(new Uint32Array(moving), 1, 'SCALAR', 5125) })
      continue
    }
    for (let i = 0; i < ix.length; i += 3) {
      const tri = ix.subarray(i, i + 3),
        [xmin, ymin, zmin, zmax] = limits[root(ix[i])]
      const [x, y, z] = [0, 1, 2].map(
        (k) => (verts[ix[i]][k] + verts[ix[i + 1]][k] + verts[ix[i + 2]][k]) / 3,
      )
      let move =
        (xmin > 0.675 || (xmin > 0.42 && !/Trim|Wood|Steel/.test(name))) &&
        ymin > 0.235 &&
        zmin > rear - 0.05 &&
        zmax < front + 0.06 &&
        zmax > rear + 0.02
      if (name === 'Gap' && zmin > rear - 0.05 && zmax < rear + 0.07) move = false
      if (name === 'Gap' && ymin > 0.77 && zmin > -0.13 && zmax > 0.68) move = false
      // Split the continuous interior lining, window surround and belt trim at the jambs.
      if (
        !move &&
        /Piano|Chrome|Wood|Trim|Steel/.test(name) &&
        x > (y > 0.92 ? 0.575 : 0.74) &&
        z > rear + 0.01 &&
        z < front - 0.08 &&
        y > 0.27 &&
        y < 1.3 &&
        z < front - 0.05 - Math.max(0, y - 0.86) * 1.95
      )
        move = true
      ;(move ? moving : fixed).push(...tri)
    }
    if (!moving.length) continue
    ix.set(fixed)
    ix.set(moving, fixed.length)
    const acc = g.accessors[p.indices]
    acc.count = fixed.length
    const indices =
      g.accessors.push({
        ...acc,
        count: moving.length,
        byteOffset: (acc.byteOffset || 0) + fixed.length * ix.BYTES_PER_ELEMENT,
      }) - 1
    door.primitives.push({ ...p, indices })
  }
  body.primitives = body.primitives.filter((p) => g.accessors[p.indices].count)
  g.nodes[0].children.push(g.nodes.length)
  g.nodes.push(
    { name: 'DriverHinge', translation: hinge, children: [g.nodes.length + 1] },
    { name: 'DriverDoor', translation: hinge.map((x) => -x), mesh: g.meshes.push(door) - 1 },
  )
  g.asset.extras.modifications = 'Index partition, driver door and hinge rig for interactive concept'
  g.buffers[0].byteLength = file.length - offset + extra.reduce((n, b) => n + b.length, 0)
  file.writeUInt32LE(g.buffers[0].byteLength, offset - 8)
  let json = JSON.stringify(g)
  json += ' '.repeat((4 - (Buffer.byteLength(json) % 4)) % 4)
  const out = Buffer.concat([file.subarray(0, 20), Buffer.from(json), file.subarray(offset - 8), ...extra])
  out.writeUInt32LE(out.length, 8)
  out.writeUInt32LE(Buffer.byteLength(json), 12)
  fs.writeFileSync('public/models/' + id + '.glb', out)
  console.log(id, door.primitives.length, hinge)
}
