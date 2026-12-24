import { buildGarage } from './garage'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { business } from '../data/vehicles'
import { tourPose } from './journey'
import * as T from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

function disposeTree(node) {
  const resources = new Set()
  node.traverse((m) => {
    if (m.isMesh || m.isSprite) {
      if (m.isMesh) resources.add(m.geometry)
      resources.add(m.material)
      if (m.material.map) resources.add(m.material.map)
    }
  })
  resources.forEach((r) => r.dispose())
}
// Original softboxes, baked once into a filtered reflection map.
function studioLight(renderer) {
  const room = new T.Scene()
  room.background = new T.Color(0x252931)
  const boxes = [
    [-1, 5, 0, 3.2, 0.1, 14, 1.15],
    [2, 4, 0, 0.17, 0.1, 13, 5],
    [5, 1.65, -1, 0.1, 0.19, 10, 7],
    [4, 3.2, -4, 0.1, 1, 5, 4],
    [-4, 1.7, -1, 0.1, 0.6, 9, 2.4],
    [-3, 3, 5, 3, 3, 0.1, 1.7],
    [1, 1.6, 5, 7, 0.12, 0.1, 3],
    [1, 1, -5, 7, 0.27, 0.1, 4],
    [0, -3, 0, 14, 0.1, 14, 0.08],
  ]
  for (const [x, y, z, w, h, d, p] of boxes) {
    const box = new T.Mesh(
      new T.BoxGeometry(w, h, d),
      new T.MeshBasicMaterial({ color: new T.Color(p, p, p * 1.03) }),
    )
    box.position.set(x, y, z)
    room.add(box)
  }
  const pm = new T.PMREMGenerator(renderer)
  const target = pm.fromScene(room, 0.02, 0.1, 25)
  pm.dispose()
  disposeTree(room)
  return target
}
function displayPlate(uv) {
  const panel = document.createElement('canvas')
  panel.width = 512
  panel.height = 112
  const ctx = panel.getContext('2d')
  ctx.fillStyle = '#11151a'
  ctx.fillRect(0, 0, 512, 112)
  ctx.fillStyle = '#ffffff'
  ctx.font = 'bold 53px Arial'
  ctx.textAlign = 'center'
  ctx.fillText(business.name, 256, 76)
  const map = new T.CanvasTexture(panel)
  map.flipY = false
  map.repeat.set(2, 8)
  map.offset.set(-Math.round(uv.getX(0) * 2), -Math.round(uv.getY(0) * 8))
  map.colorSpace = T.SRGBColorSpace
  return map
}
// Position the lens scatter from the actual projector vertices in each mesh.
function illuminate(model, projector) {
  const panel = document.createElement('canvas')
  panel.height = panel.width = 96
  const ctx = panel.getContext('2d')
  const falloff = ctx.createRadialGradient(48, 48, 0, 48, 48, 48)
  for (const [stop, alpha] of [
    [0, 0.82],
    [0.14, 0.29],
    [0.43, 0.07],
    [1, 0],
  ])
    falloff.addColorStop(stop, 'rgba(189,224,255,' + alpha + ')')
  ctx.fillStyle = falloff
  ctx.fillRect(0, 0, 96, 96)
  const material = new T.SpriteMaterial({
    map: new T.CanvasTexture(panel),
    blending: T.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  })
  model.updateMatrixWorld(true)
  const pos = projector.geometry.attributes.position
  const v = new T.Vector3()
  for (const sign of [-1, 1]) {
    const center = new T.Vector3()
    let count = 0
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(projector.matrixWorld)
      if (sign * v.x > 0) {
        center.add(v)
        count++
      }
    }
    if (!count) continue
    const lens = new T.Sprite(material)
    lens.position.copy(center.divideScalar(count))
    lens.position.z += 0.049
    lens.scale.set(0.55, 0.41, 1)
    model.add(lens)
  }
  return material
}
function shadow() {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 512
  const ctx = c.getContext('2d')
  // Some WebKit canvases silently ignore ctx.filter. Bake a soft contact field there.
  if ('filter' in ctx) {
    ctx.filter = 'blur(15px)'
    ctx.fillRect(39, 53, 178, 406)
    ctx.filter = 'blur(5px)'
    ctx.fillRect(54, 73, 148, 366)
    for (let x of [51, 205]) for (let y of [125, 391]) ctx.fillRect(x - 14, y - 19, 28, 38)
  } else {
    const field = ctx.createImageData(256, 512)
    for (let y = 0; y < 512; y++)
      for (let x = 0; x < 256; x++) {
        const u = Math.abs(x - 128),
          v = Math.abs(y - 256)
        const chassis = Math.exp(-((u / 90) ** 6 + (v / 211) ** 10))
        const tyre = Math.exp(-(((u - 77) / 15) ** 2 + ((v - 131) / 22) ** 2))
        field.data[4 * (y * 256 + x) + 3] = 255 * Math.min(1, chassis * 1.12 + tyre)
      }
    ctx.putImageData(field, 0, 0)
  }
  const plane = new T.Mesh(
    new T.PlaneGeometry(2.74, 5.86),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(c),
      transparent: true,
      opacity: 0.91,
      depthWrite: false,
    }),
  )
  plane.rotation.x = -Math.PI / 2
  plane.position.y = -0.004
  return plane
}
export function createStudio(canvas, garage = false) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' })
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(20, 1, 0.035, 50),
    env = studioLight(renderer)
  scene.environment = env.texture
  const set = garage && buildGarage(scene, canvas.clientWidth < 760)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const key = new T.DirectionalLight(0xfffaf0, garage ? 1.17 : 1.8)
  key.position.set(3, 5, 5)
  scene.add(key, new T.HemisphereLight(0xf0f6ff, 0x464140, garage ? 0.34 : 0.9), shadow())
  let orbit = 0.92,
    car,
    hinge,
    paints = [],
    lights = [],
    scatter,
    intensity = 1,
    qualityTimer,
    moving = false,
    previousP = 0,
    frame = 0,
    visible = true,
    dirty = true,
    angle = 0,
    last = 0,
    params = { yaw: 0.92, door: false },
    dead = false
  const draw = (now) => {
    frame = 0
    if (dead || !visible || !car || !canvas.clientWidth || !canvas.clientHeight) return
    const { yaw, door, paint, cabin } = params
    camera.clearViewOffset()
    const targetLight = params.lamps === false ? 0 : 1
    const goal = door ? 1.01 : 0
    const dt = Math.min(0.06, (now - last) / 1000)
    last = now
    intensity = reduced.matches ? targetLight : T.MathUtils.damp(intensity, targetLight, 10, dt)
    if (Math.abs(targetLight - intensity) < 0.008) intensity = targetLight
    lights.forEach((m) => (m.emissiveIntensity = intensity * 3.2))
    if (set) set.headlight.value = intensity
    // Lower the pixel budget during sustained camera input, then draw one full frame.
    if (params.tour && !reduced.matches && params.tour.current !== previousP) {
      previousP = params.tour.current
      if (!moving) dirty = true
      moving = true
      clearTimeout(qualityTimer)
      qualityTimer = setTimeout(() => {
        moving = false
        dirty = true
        schedule()
      }, 230)
    }
    angle = reduced.matches ? goal : T.MathUtils.damp(angle, goal, 7, dt)
    if (Math.abs(goal - angle) < 0.003) angle = goal
    hinge.rotation.y = -angle
    paints.forEach((m) => m.color.set('#' + paint))
    if (dirty) {
      const w = canvas.clientWidth,
        h = canvas.clientHeight
      renderer.setPixelRatio(
        Math.min(1.5, devicePixelRatio, Math.sqrt((moving ? 950000 : 3200000) / (w * h))),
      )
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      dirty = false
    }
    if (params.shot) {
      const [x, y, z, tx, ty, tz, fov] = params.shot
      camera.position.set(x, y, z)
      camera.lookAt(tx, ty, tz)
      camera.fov = fov
    } else if (params.tour) {
      const stacked = matchMedia('(max-width:599px), (max-aspect-ratio:11/10)').matches
      const pose = tourPose(params.tour.current, camera.aspect, stacked)
      camera.fov = pose.fov
      const { clientWidth: w, clientHeight: h } = canvas
      const p = params.tour.current
      const shift = stacked ? 0.012 : 0.16
      camera.setViewOffset(w, h, -shift * w, (stacked ? -0.075 : 0.045) * h, w, h)
      key.position.x = 2.8 + Math.sin(p * 5) * 3
      scene.environmentRotation.y = 0.16 * Math.sin(p * 6)
      const [x, y, z] = pose.position
      const [tx, ty, tz] = pose.target
      const dx = x - tx
      const dz = z - tz
      const yaw = (params.tour.yaw || 0) * (1 - T.MathUtils.smoothstep(p, 0.3, 0.49))
      // Allow room for the projected far bumper during manual orbit.
      camera.fov = T.MathUtils.radToDeg(
        2 *
          Math.atan(
            Math.tan(T.MathUtils.degToRad(camera.fov / 2)) *
              (1 + 0.155 * T.MathUtils.smoothstep(Math.abs(yaw), 0, 0.58)),
          ),
      )
      camera.position.set(
        tx + dx * Math.cos(yaw) + dz * Math.sin(yaw),
        y,
        tz - dx * Math.sin(yaw) + dz * Math.cos(yaw),
      )
      camera.lookAt(...pose.target)
      hinge.rotation.y = -pose.door
    } else if (cabin) {
      camera.fov = 65
      camera.position.set(0.13, 1.02, -0.58)
      camera.lookAt(0.11, 0.71, 0.62)
    } else {
      const dist = 9.6
      const height = Math.max(2.48, 5.52 / camera.aspect)
      camera.fov = (2 * Math.atan(height / (2 * dist)) * 180) / Math.PI
      const delta = Math.atan2(Math.sin(yaw - orbit), Math.cos(yaw - orbit))
      if (Math.abs(delta) < 0.002 || reduced.matches) orbit = yaw
      else {
        orbit += delta * (1 - Math.exp(-11 * dt))
        schedule()
      }
      camera.position.set(dist * Math.sin(orbit), 1.92, dist * Math.cos(orbit))
      camera.lookAt(0, 0.68, 0)
    }
    if (scatter)
      scatter.opacity =
        intensity * T.MathUtils.smoothstep(camera.position.z / camera.position.length(), 0.1, 0.78)
    camera.updateProjectionMatrix()
    renderer.render(scene, camera)
    if (angle !== goal || intensity !== targetLight) schedule()
  }
  function schedule() {
    if (!frame && visible && !dead) frame = requestAnimationFrame(draw)
  }
  const observer = new ResizeObserver(() => {
    dirty = true
    schedule()
  })
  observer.observe(canvas)
  return {
    async load(url, signal) {
      const res = await fetch(url, { signal })
      if (!res.ok) throw Error('GLB ' + res.status)
      const { scene: model } = await new GLTFLoader()
        .setMeshoptDecoder(MeshoptDecoder)
        .parseAsync(await res.arrayBuffer(), '')
      if (dead || signal.aborted) {
        disposeTree(model)
        return
      }
      const pivot = model.getObjectByName('DriverHinge')
      if (!pivot) {
        disposeTree(model)
        throw Error('Missing hinge')
      }
      if (car) {
        scene.remove(car)
        disposeTree(car)
      }
      car = model
      hinge = pivot
      paints = []
      lights = []
      let projector
      angle = 0
      orbit = params.yaw ?? 0.92
      car.traverse((o) => {
        if (!o.isMesh) return
        const m = o.material
        if (/^Paint_(?!Black)/.test(m.name)) {
          const coat = new T.MeshPhysicalMaterial()
          coat.color.copy(m.color)
          coat.side = m.side
          coat.metalness = 0.83
          coat.roughness = 0.26
          coat.clearcoat = 0.68
          coat.clearcoatRoughness = 0.12
          o.material = coat
          paints.push(coat)
          m.dispose()
        }
        if (m.name === 'Glass') {
          m.transparent = true
          m.depthWrite = false
          m.opacity = garage ? 0.72 : 0.5
          m.roughness = 0.09
          m.metalness = 0.36
          m.color.set(0x121922)
        }
        if (m.name === 'Lens' || m.name === 'Lens_Red') {
          m.transparent = true
          m.opacity = 0.16
          m.depthWrite = false
        }
        if (m.name === 'Projector') {
          projector = o
          m.emissive.set(0xddf5ff)
          lights.push(m)
        }
        if (m.name === 'Plate') {
          m.map?.dispose()
          m.map = displayPlate(o.geometry.attributes.uv)
          m.emissiveMap = m.map
          m.emissive.set(0xffffff)
        }
        if (m.name === 'LED') {
          m.emissive.set(0xe4f6ff)
          lights.push(m)
        }
      })
      scatter = garage && projector && illuminate(car, projector)
      scene.add(car)
      draw(performance.now())
    },
    update(next) {
      params = next
      schedule()
    },
    visible(on) {
      visible = on
      if (on) schedule()
    },
    destroy() {
      dead = true
      clearTimeout(qualityTimer)
      cancelAnimationFrame(frame)
      observer.disconnect()
      disposeTree(scene)
      env.dispose()
      if (set) set.dispose()
      renderer.dispose()
    },
  }
}
