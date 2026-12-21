import { postcard } from './postcard.js'
import * as T from 'three'
import { build, rng, vec } from './models.js'

export function sky(canvas) {
  const paint = () => {
    const w = canvas.clientWidth,
      h = canvas.clientHeight,
      dpr = Math.min(2, devicePixelRatio)
    canvas.width = w * dpr
    canvas.height = h * dpr
    const ctx = canvas.getContext('2d')
    ctx.scale(dpr, dpr)
    const rand = rng('night')
    for (let i = 0; i < (w * h) / 1270; i++) {
      const x = w * rand(),
        y = h * rand(),
        s = 0.32 + rand() ** 6 * 1.18
      ctx.fillStyle = ['#aecbff', '#e9ddff', '#ffecbe', '#ffffff'][i % 4]
      ctx.globalAlpha = 0.22 + rand() * 0.73
      ctx.beginPath()
      ctx.arc(x, y, s, 0, Math.PI * 2)
      ctx.fill()
    }
    for (let j = 0; j < 28; j++) {
      const x = w * rand(),
        y = h * rand(),
        s = rand() * 4 + 2
      ctx.fillStyle = j % 3 ? '#aaa3ff' : '#ffdf9a'
      ctx.globalAlpha = 0.45 + rand() * 0.53
      ctx.beginPath()
      ctx.moveTo(x, y - s * 1.32)
      for (let a = 0; a < 4; a++) {
        const angle = (a * Math.PI) / 2
        ctx.quadraticCurveTo(x, y, x + Math.cos(angle) * s, y + Math.sin(angle) * s * 1.32)
      }
      ctx.fill()
    }
    ctx.globalAlpha = 0.18
    ctx.strokeStyle = '#ada3ff'
    ctx.lineWidth = 0.8
    for (const [a, b, angle] of [
      [0.58, 0.23, -0.31],
      [0.75, 0.36, -0.31],
    ]) {
      ctx.beginPath()
      ctx.ellipse(w * 0.5, h * 0.48, w * a, h * b, angle, 0, Math.PI * 2)
      ctx.stroke()
    }
  }
  paint()
  window.addEventListener('resize', paint)
  return () => window.removeEventListener('resize', paint)
}

export function scene(mount, world, labels, onSelect) {
  const { root, anchors, flags } = build(world)
  const scene = new T.Scene()
  const cam = new T.OrthographicCamera(-2, 2, 2, -2, 0.1, 50)
  cam.position.set(0, 0, 8)
  cam.lookAt(0, 0, 0)
  const gl = new T.WebGLRenderer({ alpha: true, antialias: true })
  gl.setPixelRatio(Math.min(devicePixelRatio, 2))
  gl.shadowMap.enabled = true
  gl.shadowMap.type = T.PCFSoftShadowMap
  const canvas = gl.domElement
  canvas.setAttribute('aria-hidden', 'true')
  mount.append(canvas)
  const sun = new T.DirectionalLight(0xfff1d6, 2.32)
  sun.position.set(-3, 6, 4)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { top: 1.9, bottom: -1.9, left: -1.9, right: 1.9, near: 2, far: 13 })
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.normalBias = 0.003
  sun.shadow.bias = -0.00028
  const rim = new T.DirectionalLight(0xffe5fb, 2.5)
  rim.position.set(2, 3, -4)
  const fill = new T.HemisphereLight(0xfffaff, 0xb3bcff, 1.82)
  scene.add(root, sun, rim, fill)
  const tilt = new T.Quaternion(),
    yaw = new T.Quaternion()
  const motion = !matchMedia('(prefers-reduced-motion: reduce)').matches
  let z = 1,
    tx = 0,
    ty = 0,
    rx = 0,
    ry = 0,
    zoom = 1,
    w,
    h,
    unit,
    dirty = true,
    frame,
    drag = null,
    velocity = 0
  let picked = null
  function resize() {
    w = mount.clientWidth
    h = mount.clientHeight
    unit = Math.min(w * (w < 650 ? 0.332 : 0.278), h * 0.334)
    gl.setSize(w, h)
    dirty = true
    update()
  }
  function draw() {
    const k = unit * zoom
    cam.left = -w / (2 * k)
    cam.right = -cam.left
    cam.top = h / (2 * k)
    cam.bottom = -cam.top
    cam.updateProjectionMatrix()
    root.quaternion
      .copy(tilt.setFromAxisAngle(vec(1, 0, 0), rx))
      .multiply(yaw.setFromAxisAngle(vec(0, 1, 0), ry))
    root.position.y = -0.091
    gl.render(scene, cam)
    const placed = []
    anchors.forEach((a, i) => {
      const p = a.clone().applyQuaternion(root.quaternion).add(root.position)
      const el = labels[i]
      const x = w / 2 + p.x * k,
        y = h / 2 - p.y * k
      const compact = w < 650
      const side = p.x < 0 ? -1 : 1
      const gap = compact ? 12 : 22
      const dx = compact ? [-29, 30, -7, 30, -44][i] : side * [0.59, 0.68, 0.64, 0.7, 0.8][i] * unit
      const dy = compact ? [-54, -54, 49, 73, 60][i] : [-0.16, -0.18, 0.11, 0.28, 0.35][i] * unit
      const half = el.offsetWidth / 2
      const cx = T.MathUtils.clamp(x + dx, half + gap, w - half - gap)
      let cy = T.MathUtils.clamp(y + dy, 24, h - 22)
      for (const r of placed) {
        if (Math.abs(cx - r.cx) < r.half + half + 7 && Math.abs(cy - r.cy) < 42) cy = r.cy + 44
      }
      const show = p.z > 0.04 && cy <= h - 12 && y >= 0 && y < h && x >= 0 && x < w
      if (show) placed.push({ cx, cy, half })
      el.style.visibility = show ? 'visible' : 'hidden'
      el.style.transform = 'translate3d(' + cx + 'px,' + cy + 'px,0) translate(-50%,-50%)'
      const tail = el.firstElementChild
      tail.style.width = Math.hypot(x - cx, y - cy) + 'px'
      tail.style.transform = 'rotate(' + Math.atan2(y - cy, x - cx) + 'rad)'
    })
  }
  function update() {
    if (frame) return
    frame = requestAnimationFrame(() => {
      frame = 0
      if (!drag && Math.abs(velocity) > 0.0003) {
        ty += velocity
        velocity *= 0.91
      }
      const d = Math.abs(tx - rx) + Math.abs(ty - ry) + Math.abs(z - zoom)
      if (!dirty && d < 0.00014) return
      const f = !motion ? 1 : drag ? 0.53 : 0.185
      rx += (tx - rx) * f
      ry += (ty - ry) * f
      zoom += (z - zoom) * f
      dirty = false
      draw()
      if (d > 0.00012) update()
    })
  }
  function control(action) {
    velocity = 0
    if (action === 'home') {
      tx = 0
      ty = 0
      z = 1
    }
    if (action === 'in' || action === 'out')
      z = T.MathUtils.clamp(z + (action === 'in' ? 0.15 : -0.15), 0.72, 1.6)
    if (action === 'left' || action === 'right') ty += (action === 'right' ? 1 : -1) * 0.47
    if (action === 'up' || action === 'down')
      tx = T.MathUtils.clamp(tx + (action === 'down' ? -1 : 1) * 0.28, -1.37, 1.37)
    update()
  }
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId)
    velocity = 0
    drag = { x: e.clientX, y: e.clientY, dist: 0, id: e.pointerId }
  }
  canvas.onpointermove = (e) => {
    const r = canvas.getBoundingClientRect()
    if (!drag) {
      let min = 0.255
      picked = null
      anchors.forEach((a, i) => {
        const p = a.clone().applyQuaternion(root.quaternion).add(root.position)
        const d = Math.hypot(
          (e.clientX - r.left - w * 0.5) / (unit * zoom) - p.x,
          (e.clientY - r.top - h * 0.5) / (unit * zoom) + p.y,
        )
        if (d < min && p.z > 0) {
          picked = i
          min = d
        }
      })
      canvas.style.cursor = picked === null ? 'grab' : 'pointer'
      return
    }
    if (e.pointerId !== drag.id) return
    canvas.style.cursor = 'grabbing'
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y
    velocity = motion ? T.MathUtils.clamp(dx / unit, -0.055, 0.055) : 0
    drag.dist += Math.hypot(dx, dy)
    ty += dx / unit
    tx = T.MathUtils.clamp(tx + dy / unit, -1.37, 1.37)
    drag.x = e.clientX
    drag.y = e.clientY
    update()
  }
  canvas.onpointerup = (e) => {
    const tap = drag?.dist < 6
    drag = null
    if (tap) {
      canvas.onpointermove(e)
      if (picked !== null) onSelect(picked)
    }
    canvas.style.cursor = 'grab'
  }
  canvas.onpointercancel = () => {
    drag = null
    velocity = 0
  }
  canvas.onwheel = (e) => {
    e.preventDefault()
    control(e.deltaY > 0 ? 'out' : 'in')
  }
  const observer = new ResizeObserver(resize)
  observer.observe(mount)
  resize()
  return {
    control,
    save(visited) {
      postcard(world, visited, gl, scene, cam)
    },
    visit(indices) {
      flags.forEach((flag, i) => {
        flag.visible = indices.includes(i)
      })
      dirty = true
      update()
    },
    destroy() {
      cancelAnimationFrame(frame)
      observer.disconnect()
      root.traverse((o) => {
        o.geometry?.dispose()
        o.material?.dispose()
        if (o.isInstancedMesh) o.dispose()
      })
      sun.shadow.dispose()
      gl.dispose()
      canvas.remove()
    },
  }
}
