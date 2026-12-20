let railway,railLoad
import {profile} from './station-profile.js'
import {sizes} from './pod-service.js?v=3'
import {roadCar} from './road-car.js'

const views = new WeakMap()
const length = 6, pitch = length + 1 // One metre between bodies, as in peak-service.js.

function railPods(T) {
  // Keep the actual station vehicles and guideway. Only these meshes go to the GPU.
  const station = new T.Group()
  railway(T, station, 'junner', () => {}, station, length)
  const cars = Array.from({length:4}, (_, i) => {
    const car = station.getObjectByName('Autonomous pod ' + (i + 1))
    for (const part of car.children) part.position.x = 0 // Close the sliding doors.
    return car
  })
  const {deck, trackZ, carrier} = profile
  const track = new T.Group()
  track.position.set(0, -deck, -trackZ)
  for (const part of [...station.children]) {
    const {y,z} = part.position
    if (part.isMesh && Math.abs(z-trackZ)<1 && y<=deck-carrier && y>deck-1) track.add(part)
  }
  const group = new T.Group()
  group.add(track, ...cars)
  return {group, cars}
}

function build(T, canvas) {
  const scene = new T.Scene(), camera = new T.OrthographicCamera()
  const key = new T.DirectionalLight(0xfff4d6, 2.1)
  key.position.set(-4, 7, -6)
  const rim = new T.DirectionalLight(0x8de9ff, 2.7)
  rim.position.set(4, 3, 5)
  scene.add(key, rim, new T.HemisphereLight(0xe9ffff, 0x557d84, 1.45))
  const renderer = new T.WebGLRenderer({canvas, alpha:true, antialias:true})
  let width, height, rail, road
  return {
    draw(n, w, h, vehicle) {
      const driving = vehicle === 'road'
      if (driving && !road) scene.add(road = roadCar(T))
      if (!driving && !rail) {
        rail = railPods(T)
        scene.add(rail.group)
      }
      if (road) road.visible = driving
      if (rail) rail.group.visible = !driving
      if (!driving) rail.cars.forEach((car, i) => {
        car.visible = i < n
        car.position.set((i-(n-1)/2)*pitch, 0, 0)
      })
      const span = n*pitch-1
      const halfHeight = driving ? Math.max(1.16, 2.72*h/w) : Math.max(2.18, (span + 2.2)*h/(2*w))
      const halfWidth = halfHeight*w/h
      camera.position.set(driving?10:7, driving?4.6:5.2, -26)
      camera.lookAt(0, driving ? .77 : .82, 0)
      Object.assign(camera, {left:-halfWidth, right:halfWidth, top:halfHeight, bottom:-halfHeight})
      camera.updateProjectionMatrix()
      if (w !== width || h !== height) {
        renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
        renderer.setSize(w, h, false)
        width = w
        height = h
      }
      renderer.render(scene, camera)
    },
    dispose() {
      const resources = new Set()
      scene.traverse(part => {
        if (part.isMesh) {
          resources.add(part.geometry).add(part.material)
          if (part.material.map) resources.add(part.material.map)
        }
      })
      for (const resource of resources) resource.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    }
  }
}

// One renderer per visible host, redrawn only on an actual change.
export function showTrain(host, n, vehicle='rail') {
  const count = vehicle==='road' ? 1 : Math.min(4, Math.max(1, Math.round(n) || 1))
  const previous = views.get(host)
  if (previous) {
    if (previous.canvas.parentNode === host) {
      previous.update(count, vehicle)
      return previous.dispose
    }
    previous.dispose()
  }
  const canvas = document.createElement('canvas')
  canvas.setAttribute('role', 'img')
  canvas.style.cssText = 'display:block;width:100%;height:100%;background:radial-gradient(ellipse at 50% 55%,#204954,#071921 80%)'
  let view, loading, current, last, mode
  const resize = new ResizeObserver(draw)
  function dispose() {
    if (views.get(host)?.canvas !== canvas) return
    views.delete(host)
    resize.disconnect()
    canvas.removeEventListener('webglcontextrestored', restore)
    view?.dispose()
    canvas.remove()
  }
  function restore() {
    last = null
    draw()
  }
  function draw() {
    if (views.get(host)?.canvas !== canvas) return
    if (canvas.parentNode !== host || (!host.isConnected && view)) return dispose()
    if (!host.isConnected) return
    const w = canvas.clientWidth, h = canvas.clientHeight
    if (!w || !h) return
    const key = [mode, current, w, h].join('/')
    if (last === key) return
    if (mode==='rail' && !railway) {
      railLoad ??= import('./station-rail.js?v=axis').then(m => { railway = m.railway })
      railLoad.then(draw).catch(fallback)
      return
    }
    if (!window.THREE) {
      loading ??= import('./three.min.js').then(draw).catch(fallback)
      return
    }
    try {
      view ??= build(window.THREE, canvas)
      view.draw(current, w, h, mode)
      last = key
    } catch { fallback() }
  }
  function fallback() {
    if (canvas.parentNode !== host) return
    host.textContent = canvas.getAttribute('aria-label')
    dispose()
  }
  function update(value, type) {
    current = value
    mode = type
    canvas.setAttribute('aria-label', type==='road'
      ? 'Four-seat autonomous electric car concept with rubber tyres on a sealed road'
      : value+' × 6 m rail pods, '+(value*sizes[length].seats)+' seats, '+(value*pitch-1)+' m overall')
    draw()
  }
  views.set(host, {canvas, update, dispose})
  host.replaceChildren(canvas)
  canvas.addEventListener('webglcontextrestored', restore)
  resize.observe(canvas)
  update(count, vehicle)
  return dispose
}
