import * as T from 'three'

import { ecology } from './ecology.js'
import { kits } from './biomes.js'
const tau = Math.PI * 2
const up = new T.Vector3(0, 1, 0)
export const vec = (...args) => new T.Vector3(...args)
export function rng(seed) {
  let n = 1329
  for (const char of seed) n = Math.imul(31, n) + char.charCodeAt(0)
  return () => ((n = Math.imul(1664525, n) + 1013904223) >>> 0) / 4294967296
}

export function build(world) {
  const root = new T.Group(),
    rand = rng(world.name)
  const pick = (a) => a[Math.floor(rand() * a.length)]
  const batches = new Map(),
    terrains = []
  const clay = new T.MeshStandardMaterial({ roughness: 0.86, flatShading: true })
  const soft = new T.MeshStandardMaterial({ roughness: 0.85 })
  const glow = new T.MeshBasicMaterial()
  const shapes = {
    light: new T.BoxGeometry(),
    pearl: new T.SphereGeometry(1, 8, 6),
    hoop: new T.TorusGeometry(1, 0.008, 6, 96).rotateX(Math.PI / 2),
    block: new T.BoxGeometry(),
    ball: new T.SphereGeometry(1, 12, 9),
    rock: new T.DodecahedronGeometry(1),
    pine: new T.ConeGeometry(1, 1, 9),
    post: new T.CylinderGeometry(1, 1, 1, 10),
    roof: new T.CylinderGeometry(0.57, 1, 1, 4).rotateY(Math.PI / 4),
    sail: new T.ConeGeometry(1, 1, 3),
    cone: new T.CylinderGeometry(0.32, 1, 1, 12),
  }
  const group = (parent, x = 0, y = 0, z = 0) => {
    const g = new T.Group()
    g.position.set(x, y, z)
    parent.add(g)
    return g
  }
  // Build in local coordinates and batch the identical shapes after placement.
  function put(parent, shape, c, x, y, z, w, h = w, d = w) {
    const g = group(parent, x, y, z)
    g.scale.set(w, h, d)
    if (!batches.has(shape)) batches.set(shape, [])
    batches.get(shape).push([g, c])
    return g
  }
  const block = (p, ...args) => put(p, 'block', ...args)
  const ball = (p, ...args) => put(p, 'ball', ...args)
  const rock = (p, ...args) => put(p, 'rock', ...args)
  const post = (p, ...args) => put(p, 'post', ...args)
  function beam(p, c, a, b, r) {
    const delta = b.clone().sub(a)
    post(p, c, ...a.clone().lerp(b, 0.5).toArray(), r, delta.length()).quaternion.setFromUnitVectors(
      up,
      delta.normalize(),
    )
  }
  function mount(n, h = 1) {
    const g = group(root, ...n.clone().multiplyScalar(h).toArray())
    g.quaternion.setFromUnitVectors(up, n)
    return g
  }
  function surface(x, y, away = false) {
    return vec(x, y, (away ? -1 : 1) * Math.sqrt(Math.max(0.005, 1 - x * x - y * y))).normalize()
  }
  const theme = world.theme,
    japan = theme === 'sakura',
    ice = theme === 'ice',
    sea = theme === 'ocean'
  const leaf = japan
    ? ['#f980ae', '#ffaac9', '#ffd1df', '#fa90b3']
    : ['#339b75', '#97ca57', '#44b396', '#69bd80']
  const grass = ice ? '#eaeeff' : sea ? '#91d988' : japan ? '#a4d765' : world.land || '#8cd066'
  const ink = '#233153',
    red = '#ef3825',
    ivory = '#fff1ca',
    gold = '#ffba49'
  const ocean = new T.Mesh(
    new T.IcosahedronGeometry(1, 16),
    theme === 'orbit'
      ? new T.MeshBasicMaterial({ color: world.water })
      : new T.MeshStandardMaterial({
          color: world.water || '#21badb',
          roughness: 0.38,
          flatShading: true,
        }),
  )
  ocean.receiveShadow = true
  root.add(ocean)
  // A radial coastline on the sphere, from the meadow down to the surf.
  function land(n, rx, rz, level = 1.055) {
    const p = mount(n, 0)
    const count = 42,
      phase = rand() * tau,
      ring = []
    for (let i = 0; i < count; i++) {
      const a = (tau * i) / count,
        r = 0.99 + 0.065 * Math.cos(5 * a + phase) + 0.07 * Math.sin(3 * a) + rand() * 0.055
      ring.push([Math.cos(a) * rx * r, Math.sin(a) * rz * r])
    }
    const points = [],
      colors = []
    function band(f, h) {
      return ring.map(([x, z]) =>
        vec(x * f, Math.sqrt(Math.max(0.01, 1 - (x * x + z * z) * f * f)), z * f).multiplyScalar(h),
      )
    }
    let prev = band(0, level)
    for (const [f, h, col] of [
      [0.33, level, grass],
      [0.65, level, grass],
      [0.93, level, grass],
      [0.965, level - 0.009, grass],
      [0.994, 1.023, kits[theme] ? world.land : ice ? '#adc3e1' : '#ce955b'],
      [1.035, 1.011, kits[theme]?.accent || '#ffdb90'],
      [1.065, 1.004, theme === 'neon' ? '#561b81' : '#99efdf'],
      [1.11, 0.995, theme === 'neon' ? '#6b56ad' : '#59dcdc'],
    ]) {
      const next = band(f, h)
      for (let i = 0; i < count; i++) {
        const j = (i + 1) % count
        const tint = new T.Color(col).multiplyScalar(0.94 + rand() * 0.075)
        for (const v of [prev[i], next[j], next[i], prev[i], prev[j], next[j]]) {
          points.push(...v.toArray())
          colors.push(...tint.toArray())
        }
      }
      prev = next
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    geo.computeVertexNormals()
    const m = new T.Mesh(geo, new T.MeshStandardMaterial({ vertexColors: true, flatShading: true }))
    m.receiveShadow = true
    p.add(m)
    terrains.push(m)
    return (x, z, h = level) =>
      mount(vec(x, Math.sqrt(Math.max(0.01, 1 - x * x - z * z)), z).applyQuaternion(p.quaternion), h)
  }
  function tree(p, s = 1, blossom = false) {
    p.scale.setScalar(s)
    post(p, '#713c3b', 0, 0.061, 0, 0.014, 0.14)
    if (blossom) {
      const hot = pick(leaf)
      for (let i = 0; i < 7; i++) {
        const a = (i * tau) / 6,
          x = i === 6 ? 0 : 0.05 * Math.cos(a),
          z = i === 6 ? 0 : 0.049 * Math.sin(a)
        rock(
          p,
          i % 3 === 0 ? pick(leaf) : hot,
          x,
          i === 6 ? 0.19 : 0.138 + rand() * 0.025,
          z,
          0.062,
          0.058,
          0.062,
        ).rotation.y = a
      }
    } else {
      const green = pick(['#0b8768', '#20975c', '#26765c', '#32a989'])
      for (let j = 0; j < 3; j++)
        put(
          p,
          'pine',
          ice && j === 2 ? '#fbfdff' : green,
          0,
          0.085 + j * 0.052,
          0,
          0.067 - j * 0.012,
          0.134,
        )
    }
  }
  function house(p, s = 1) {
    p.scale.setScalar(s)
    const roof = ice ? '#a75348' : pick([ink, '#316078', '#c95b39'])
    block(p, ivory, 0, 0.063, 0, 0.18, 0.136, 0.138)
    for (const x of [-0.066, 0.066]) block(p, ink, x, 0.07, 0.071, 0.034, 0.041, 0.009)
    block(p, '#924334', 0, 0.045, 0.071, 0.048, 0.09, 0.01)
    for (const sign of [-1, 1]) {
      const g = block(p, roof, sign * 0.054, 0.158, 0, 0.137, 0.026, 0.183)
      g.rotation.z = -sign * 0.55
      if (ice)
        block(p, '#fffeff', sign * 0.054, 0.173, 0, 0.142, 0.013, 0.188).rotation.z = -sign * 0.55
    }
    block(p, '#ba6a47', 0.055, 0.174, -0.026, 0.031, 0.11, 0.038)
  }
  function pagoda(g) {
    block(g, '#bcb6a8', 0, 0.016, 0, 0.29, 0.052, 0.29)
    for (let i = 0; i < 5; i++) {
      const y = 0.035 + i * 0.104,
        k = 1 - i * 0.079
      block(g, ivory, 0, y + 0.048, 0, 0.206 * k, 0.108, 0.206 * k)
      for (let a = 0; a < 4; a++) {
        const side = group(g, 0, y, 0)
        side.rotation.y = (a * Math.PI) / 2
        for (let j = -2; j <= 2; j++)
          block(side, red, j * 0.05 * k, 0.049, 0.104 * k, 0.016, 0.104, 0.016)
        for (const h of [0.007, 0.071]) block(side, red, 0, h, 0.116 * k, 0.256 * k, 0.014, 0.016)
        for (const j of [-1, 1])
          block(side, ink, j * 0.118 * k, 0.103, 0.118 * k, 0.046, 0.014, 0.035).rotation.z = j * 0.35
      }
      put(g, 'roof', ink, 0, y + 0.106, 0, 0.246 * k, 0.061, 0.246 * k)
      block(g, '#3e5264', 0, y + 0.082, 0, 0.343 * k, 0.012, 0.343 * k)
    }
    post(g, gold, 0, 0.634, 0, 0.009, 0.192)
    for (let j = 0; j < 6; j++) post(g, gold, 0, 0.578 + j * 0.018, 0, 0.029 - j * 0.002, 0.009)
    ball(g, gold, 0, 0.73, 0, 0.015)
  }
  function peak(p, s = 1) {
    p.scale.setScalar(s)
    const rings = [
      [0, 0.39],
      [0.145, 0.251],
      [0.289, 0.153],
      [0.418, 0.086],
      [0.44, 0.081],
    ]
    const verts = [],
      colors = []
    const a = Array.from({ length: 24 }, (_, i) => {
      const theta = (i * tau) / 24
      return rings.map(([h, r], k) => {
        const width = r * (1 + rand() * 0.1)
        return vec(
          Math.cos(theta) * width,
          h + (k === 2 ? rand() * 0.081 - 0.061 : rand() * 0.01),
          Math.sin(theta) * width,
        )
      })
    })
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 24; i++) {
        const b = a[i],
          c = a[(i + 1) % 24],
          color = new T.Color(j >= 2 ? '#fffaff' : ice ? '#8a98b4' : '#6384c5').multiplyScalar(
            0.78 + 0.27 * rand(),
          )
        for (const v of [b[j], b[j + 1], c[j], c[j], b[j + 1], c[j + 1]]) {
          verts.push(...v.toArray())
          colors.push(...color.toArray())
        }
      }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    geo.computeVertexNormals()
    const m = new T.Mesh(
      geo,
      new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, side: T.DoubleSide }),
    )
    m.castShadow = m.receiveShadow = true
    p.add(m)
    terrains.push(m)
    post(p, '#e4ecff', 0, 0.425, 0, 0.084, 0.036)
    post(p, '#808abe', 0, 0.444, 0, 0.062, 0.005)
  }
  function tower(g) {
    const tiers = [
      [0, 0.137],
      [0.13, 0.074],
      [0.246, 0.05],
      [0.34, 0.036],
      [0.425, 0.027],
      [0.521, 0.012],
    ]
    for (let j = 0; j < tiers.length - 1; j++) {
      const [a, r] = tiers[j],
        [b, q] = tiers[j + 1],
        c = j === 3 ? 'white' : red
      for (let i = 0; i < 4; i++) {
        const s = group(g)
        s.rotation.y = (i * Math.PI) / 2
        beam(s, c, vec(r, a, r), vec(q, b, q), 0.012 - j * 0.0015)
        for (const k of [-1, 1]) beam(s, c, vec(k * r, a, r), vec(-k * q, b, q), 0.0055)
        block(s, c, 0, a, r, 2 * r, 0.012, 0.011)
      }
    }
    for (const [y, w] of [
      [0.25, 0.165],
      [0.479, 0.079],
    ]) {
      block(g, ivory, 0, y, 0, w, 0.044, w)
      block(g, ink, 0, y, 0, w + 0.003, 0.024, w + 0.003)
      block(g, red, 0, y + 0.026, 0, w + 0.008, 0.012, w + 0.008)
    }
    for (let i = 0; i < 5; i++)
      post(g, i % 2 ? ivory : red, 0, 0.528 + i * 0.029, 0, 0.012 - i * 0.001, 0.032)
  }
  function shrine(p) {
    for (const sign of [-1, 1]) {
      post(p, red, sign * 0.13, 0.166, 0, 0.026, 0.35).rotation.z = sign * 0.062
      post(p, ink, sign * 0.138, 0.025, 0, 0.033, 0.057)
      for (const z of [-0.056, 0.056]) post(p, red, sign * 0.135, 0.078, z, 0.015, 0.157)
      block(p, red, sign * 0.135, 0.128, 0, 0.038, 0.026, 0.185)
      block(p, ink, sign * 0.225, 0.387, 0, 0.099, 0.024, 0.088).rotation.z = sign * 0.2
    }
    block(p, red, 0, 0.249, 0, 0.414, 0.03, 0.04)
    block(p, red, 0, 0.335, 0, 0.45, 0.066, 0.069)
    block(p, ink, 0, 0.378, 0, 0.386, 0.023, 0.091)
    block(p, gold, 0, 0.285, 0.041, 0.047, 0.076, 0.015)
    block(p, ink, 0, 0.285, 0.05, 0.036, 0.065, 0.012)
  }
  function beacon(g) {
    put(g, 'cone', ivory, 0, 0.16, 0, 0.088, 0.35)
    post(g, red, 0, 0.339, 0, 0.082, 0.037)
    post(g, gold, 0, 0.405, 0, 0.053, 0.103)
    put(g, 'pine', red, 0, 0.506, 0, 0.084, 0.105)
    for (let i = 0; i < 6; i++)
      post(
        g,
        ink,
        0.057 * Math.sin((i * tau) / 6),
        0.402,
        0.057 * Math.cos((i * tau) / 6),
        0.005,
        0.102,
      )
  }
  function boat(g, s = 1) {
    g.scale.setScalar(s)
    ball(g, '#ad533c', 0, 0.009, 0, 0.109, 0.035, 0.048)
    ball(g, ivory, 0, 0.023, 0, 0.107, 0.025, 0.046)
    post(g, ink, 0, 0.118, 0, 0.005, 0.187)
    for (const k of [-1, 1])
      put(g, 'sail', k === 1 ? ivory : '#ff8b59', k * 0.039, 0.124, 0, 0.048, 0.14, 0.014)
  }
  function whale(g) {
    ball(g, '#45658d', 0, 0.024, 0, 0.203, 0.119, 0.123)
    ball(g, '#78a4c0', 0, 0.014, 0.025, 0.195, 0.089, 0.112)
    ball(g, ink, -0.112, 0.054, 0.111, 0.013)
    for (const i of [-1, 1]) {
      ball(g, '#486795', 0.209, 0.105, i * 0.046, 0.049, 0.044, 0.098).rotation.x = i * 0.42
      ball(g, '#486795', 0.038, 0.03, i * 0.112, 0.053, 0.033, 0.115).rotation.y = i * 0.71
      for (let j = 0; j < 4; j++)
        ball(
          g,
          '#beffff',
          -0.071 + i * 0.008 * j * j,
          0.172 + 0.052 * j - 0.011 * j * j,
          0,
          0.018 - j * 0.002,
        )
    }
  }
  function stall(g) {
    const paint = pick(['#ff564f', '#0e9886', '#f39335', '#ee487c'])
    block(g, '#91523d', 0, 0.08, 0, 0.33, 0.16, 0.21)
    block(g, ivory, 0, 0.166, 0, 0.36, 0.018, 0.24)
    for (const k of [-1, 1]) {
      post(g, ink, k * 0.153, 0.25, 0, 0.011, 0.22)
      ball(g, '#ff803b', k * 0.183, 0.247, 0, 0.039, 0.052, 0.039)
      post(g, red, k * 0.183, 0.245, 0, 0.013, 0.13)
    }
    for (let j = -3; j <= 3; j++) {
      const c = j % 2 ? ivory : paint
      block(g, c, j * 0.059, 0.336, 0.007, 0.06, 0.055, 0.296).rotation.x = 0.17
      ball(g, c, j * 0.059, 0.289, 0.146, 0.03, 0.031, 0.014)
    }
    for (let j = -1; j <= 1; j++) {
      post(g, ivory, j * 0.096, 0.189, 0.05, 0.043, 0.027)
      rock(g, gold, j * 0.096, 0.206, 0.05, 0.036, 0.032, 0.032)
    }
  }
  function bowl(g) {
    const shape = put(g, 'cone', '#d74438', 0, 0.13, 0, 0.237, 0.225)
    shape.rotation.z = Math.PI
    post(g, ivory, 0, 0.23, 0, 0.244, 0.04)
    post(g, '#d8793c', 0, 0.25, 0, 0.211, 0.017)
    ball(g, ivory, -0.082, 0.268, 0.043, 0.087, 0.024, 0.069)
    ball(g, gold, -0.081, 0.287, 0.043, 0.047, 0.022, 0.039)
    for (let j = 0; j < 14; j++) {
      const a = j * 2.4
      rock(g, j % 2 ? '#57ad50' : '#ffc884', Math.cos(a) * 0.165, 0.263, Math.sin(a) * 0.165, 0.024)
    }
    for (const k of [-1, 1])
      beam(g, '#773b28', vec(0.069, 0.23, k * 0.021), vec(0.204, 0.567, k * 0.052), 0.009)
  }
  const landmarks = {
    stall,
    bowl,
    peak,
    pagoda,
    tower,
    shrine,
    beacon,
    whale,
    house,
    boat,
    grove: (g) => tree(g, 1.52, true),
  }
  let sites
  if (kits[theme])
    sites = ecology(world, {
      root,
      vec,
      mount,
      surface,
      land,
      group,
      put,
      block,
      ball,
      rock,
      beam,
      post,
      rand,
      pick,
    })
  else {
    sites = world.spots.map((spot, i) => {
      const [x, y] = [
        [-0.26, 0.893],
        [0.59, 0.576],
        [-0.811, 0.203],
        [0.574, -0.498],
        [-0.305, -0.19],
      ][i]
      const n =
        theme === 'custom'
          ? surface(x + 0.09 * (rand() - 0.5), y + 0.07 * (rand() - 0.5))
          : surface(x, y)
      const water = ['shrine', 'boat', 'whale'].includes(spot.model)
      const size = sea ? 0.27 : i === 0 ? 0.49 : i === 4 ? 0.37 : 0.353
      const floor = water ? null : land(n, size, size * 0.92)
      const g = mount(n, water ? 0.997 : 1.05)
      g.rotation.order = 'YXZ'
      g.rotateY([0.05, -0.34, 0.25, -0.1, 0.52][i])
      if (i >= 3) g.rotateX(-0.68)
      if (spot.model === 'pagoda') g.rotateX(-0.5)
      if (spot.model === 'tower') g.rotateX(-0.28)
      if (spot.model === 'shrine') {
        if (i === 3) {
          g.position.copy(vec(0.49, -0.674, 0.63))
          g.quaternion.setFromUnitVectors(up, vec(0.24, 0.66, 0.72).normalize())
        }
      }
      if (['bowl', 'stall'].includes(spot.model) && i < 3) g.rotateX(-0.27)
      landmarks[spot.model](g)
      if (floor) {
        for (let j = 0; j < 65; j++) {
          const a = rand() * tau,
            r = size * (0.56 + 0.38 * rand()),
            u = r * Math.cos(a),
            v = r * 0.85 * Math.sin(a)
          if (j < 12 && spot.model !== 'peak')
            tree(floor(u, v), 0.4 + rand() * 0.49, japan && j % 2 === 0)
          else if (j < 17) rock(floor(u, v), '#b2b2a1', 0, 0, 0, 0.043, 0.037, 0.039)
          else
            ball(
              floor(u, v),
              pick(['#fff9c9', '#ffa746', '#fff', '#f8929b']),
              0,
              0.009,
              0,
              0.006 + rand() * 0.007,
            )
        }
      }
      return { n, g }
    })
    // Smaller islands extend all the way around the back.
    const extras = sea
      ? [
          [0.86, 0.02],
          [-0.53, -0.72],
        ]
      : [
          [0.178, 0.759],
          [0.872, 0.082],
          [-0.56, 0.592],
          [-0.534, -0.58],
          [0.038, -0.85],
          [-0.09, 0.324],
          [0.286, 0.238],
        ]
    const islands = extras.map(([x, y]) => [surface(x, y), 0.228 + rand() * 0.073])
    for (let j = 0; j < 16; j++) {
      const a = j * 2.4,
        r = Math.sqrt((j + 0.25) / 16)
      islands.push([
        surface(Math.sin(a) * r, Math.cos(a) * r, true),
        sea ? 0.145 : 0.27 + rand() * 0.115,
      ])
    }
    islands.forEach(([n, r], i) => {
      const on = land(n, r, r * 0.86, 1.038)
      if (world.theme === 'market' && i % 3 === 0) {
        const p = on(0, 0)
        p.scale.setScalar(0.61)
        stall(p)
      } else if (i === 0 || i === 3 || i === 6 || i % 5 === 3) house(on(0, 0), 0.86)
      else if (i === 1 || i === 9) beacon(on(0, 0))
      else if (i === 8 || i === 13) peak(on(0, 0), 0.72)
      else tree(on(0, 0), 0.98, japan)
      for (let j = 0; j < 9; j++) {
        const a = (tau * j) / 9
        const p = on(r * 0.68 * Math.sin(a), r * 0.51 * Math.cos(a))
        if (j % 3 === 0) rock(p, '#a6a396', 0, 0, 0, 0.041, 0.04, 0.052)
        else tree(p, 0.37 + rand() * 0.46, japan && j % 2 === 1)
      }
    })
    // A winding stone path, fishing boats and foam on the ocean.
    if (!sea)
      for (let i = 0; i < 38; i++) {
        const t = i / 37
        rock(
          mount(surface(-0.54 + 0.98 * t, 0.016 + t * 0.443 - 0.072 * Math.sin(t * 9)), 1.056),
          '#ffe1a1',
          0,
          0,
          0,
          0.022,
          0.006,
          0.017,
        )
      }
    for (const [x, y] of [
      [0.16, -0.379],
      [-0.86, -0.343],
      [0.514, 0.006],
      [0.72, -0.638],
    ]) {
      const g = mount(surface(x, y))
      g.rotateX(-0.69)
      boat(g, 0.68)
    }
    for (let j = 0; j < 1050; j++) {
      const n = vec(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize()
      const p = mount(n, 1.001)
      ball(
        p,
        pick(['#8aefff', '#d5ffff', '#5ddcfa']),
        0,
        0,
        0,
        0.01 + rand() * 0.021,
        0.0019,
        0.003 + rand() * 0.004,
      )
    }
    // Soft clusters in a second, higher orbit.
    for (const [x, y, z, size] of [
      [-1.005, 0.734, 0.12, 0.84],
      [0.31, 1.16, -0.12, 0.66],
      [1.165, -0.25, 0.21, 0.66],
      [-0.81, -0.92, 0.12, 0.61],
      [0.81, -0.9, -0.35, 0.79],
      [0.18, 0.66, -1.13, 0.9],
      [-0.8, -0.45, -0.98, 0.59],
    ]) {
      const cl = group(root, x, y, z)
      cl.scale.setScalar(size)
      for (const [u, v, w, r] of [
        [-0.137, 0, 0.001, 0.065],
        [-0.055, 0.039, -0.024, 0.09],
        [0.032, 0.072, 0.02, 0.11],
        [0.132, 0.022, 0, 0.073],
        [0.02, -0.003, 0.01, 0.103],
      ]) {
        ball(cl, '#fff8ff', u, v, w, r, r * 0.83, r)
      }
    }
  }
  root.updateMatrixWorld()
  const anchors = sites.map(({ n, g }, i) =>
    g.localToWorld(vec(0, [0.258, 0.35, 0.3, 0.24, 0.17][i], 0)),
  )
  root.clear()
  root.add(ocean)
  // Keep terrain meshes, flatten all decorative objects to one draw per shape.
  for (const landMesh of terrains) {
    landMesh.matrixWorld.decompose(landMesh.position, landMesh.quaternion, landMesh.scale)
    root.add(landMesh)
  }
  for (const [key, list] of batches) {
    const mesh = new T.InstancedMesh(
      shapes[key],
      ['light', 'pearl', 'hoop'].includes(key) ? glow : key === 'ball' ? soft : clay,
      list.length,
    )
    list.forEach(([g, col], i) => {
      mesh.setMatrixAt(i, g.matrixWorld)
      mesh.setColorAt(i, new T.Color(col))
    })
    mesh.castShadow = mesh.receiveShadow = mesh.material !== glow
    root.add(mesh)
  }
  // Each visited site adds a miniature pennant to the landscape.
  const flags = sites.map(({ n }, i) => {
    const p = mount(n, 1.035)
    p.rotateY(i * 1.7)
    const mast = new T.Mesh(
      new T.CylinderGeometry(0.005, 0.005, 0.347, 6),
      new T.MeshBasicMaterial({ color: '#fff9e6' }),
    )
    mast.position.set(0.175, 0.153, 0)
    const cloth = new T.Mesh(
      new T.BoxGeometry(0.112, 0.066, 0.012),
      new T.MeshStandardMaterial({ color: '#ffbc3b' }),
    )
    cloth.position.set(0.227, 0.29, 0)
    p.add(mast, cloth)
    p.visible = false
    return p
  })
  return { root, anchors, flags }
}

export function dispose(root) {
  root.traverse((o) => {
    o.geometry?.dispose()
    o.material?.dispose()
    if (o.isInstancedMesh) o.dispose()
  })
}
