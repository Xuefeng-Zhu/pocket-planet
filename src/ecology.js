import * as T from 'three'
import { kits } from './biomes.js'

// Build local miniatures with the same instancing pipeline as the classic islands.
export function ecology(world, tools) {
  const { root, vec, mount, surface, land, group, put, block, ball, rock, beam, post, rand, pick } =
    tools
  const theme = world.theme,
    kit = kits[theme],
    tau = 2 * Math.PI
  const neon = (p, c, ...args) => put(p, 'light', c, ...args)
  const ring = (p, c, r, y = 0) => put(p, 'hoop', c, 0, y, 0, r)
  const light = (p, c, ...args) => put(p, 'pearl', c, ...args)
  const gold = '#ffbf44',
    milk = '#fff5de',
    navy = '#152048',
    cyan = '#53fffa',
    rose = '#ff4587'
  const signature = Array.from(world.name).reduce((s, c) => (s * 31 + c.codePointAt(0)) >>> 0, 1)
  const variant = signature % 4
  const phase = rand() * tau
  const polar = (i, n, r) => [Math.cos(phase + (tau * i) / n) * r, Math.sin(phase + (tau * i) / n) * r]
  const jitter = (a) => a * (0.87 + 0.25 * rand())
  const hue = pick([cyan, '#c299ff', '#fb69dc', '#ffa153'])
  function dino(p, c) {
    ball(p, c, 0, 0.153, 0, 0.151, 0.109, 0.085)
    for (const dx of [-0.085, 0.085])
      for (const z of [-0.047, 0.047]) {
        post(p, c, dx, 0.068, z, 0.029, 0.147)
        ball(p, '#f9d887', dx + 0.01, 0.018, z, 0.036, 0.019, 0.032)
      }
    for (let i = 0; i < 9; i++) {
      const u = i / 8
      ball(p, c, 0.1 + 0.09 * Math.sin(u * 1.8), 0.17 + 0.243 * u, 0, 0.068 - 0.03 * u)
      ball(p, c, -0.1 - 0.225 * u, 0.157 + 0.05 * u ** 2 - 0.04 * Math.sin(u * 3), 0, 0.062 - 0.051 * u)
    }
    ball(p, c, 0.212, 0.421, 0, 0.086, 0.058, 0.056)
    ball(p, '#f3d99e', 0.25, 0.403, 0, 0.062, 0.035, 0.054)
    for (const z of [-1, 1]) {
      ball(p, navy, 0.218, 0.436, z * 0.051, 0.012)
      ball(p, milk, 0.221, 0.439, z * 0.06, 0.004)
    }
    for (let i = 0; i < 6; i++)
      put(p, 'pine', '#ffba55', -0.15 + 0.045 * i, 0.243 - (0.026 * (i - 3) ** 2) / 4, 0, 0.024, 0.06)
    for (let i = 0; i < 3; i++) ball(p, '#ffed9d', -0.055 + i * 0.049, 0.18, 0.078, 0.015)
  }
  function fern(p, s) {
    p.scale.setScalar(s)
    post(p, '#965334', 0, 0.111, 0, 0.018, 0.23)
    for (let i = 0; i < 7; i++) {
      const a = group(p, 0, 0.208, 0)
      a.rotation.y = (i * tau) / 7
      ball(a, pick(['#519939', '#99de4c', '#49af49']), 0.076, 0, 0, 0.1, 0.019, 0.034).rotation.z =
        i % 2 ? 0.34 : -0.23
    }
  }
  function volcano(p) {
    put(p, 'cone', '#614951', 0, 0.175, 0, 0.29, 0.39)
    put(p, 'cone', '#b3513a', 0, 0.31, 0, 0.154, 0.146)
    light(p, '#ff7730', 0, 0.38, 0, 0.078, 0.012, 0.078)
    for (let j = 0; j < 7; j++) {
      const a = (tau * j) / 7
      beam(
        p,
        '#ff6520',
        vec(0.07 * Math.cos(a), 0.377, 0.07 * Math.sin(a)),
        vec(0.24 * Math.cos(a), 0.09, 0.24 * Math.sin(a)),
        0.014,
      )
      if (j < 4)
        rock(p, j % 2 ? '#ffe3b5' : '#db9385', 0.018 * j, 0.46 + 0.059 * j, 0, 0.049 + j * 0.011)
    }
  }
  function jelly(p, c) {
    ball(p, c, 0, 0.36, 0, 0.15, 0.115, 0.15)
    ring(p, milk, 0.13, 0.32)
    for (let j = 0; j < 7; j++) {
      const [x, z] = polar(j, 7, 0.091)
      for (let i = 0; i < 7; i++)
        ball(
          p,
          j % 2 ? c : milk,
          x + 0.023 * Math.sin(i + j),
          0.295 - i * 0.033,
          z,
          0.012,
          0.026,
          0.011,
        )
    }
    for (const x of [-0.054, 0.054]) ball(p, navy, x, 0.35, 0.143, 0.013)
  }
  function coral(p, c) {
    for (let i = -1; i <= 1; i++) {
      const tip = vec(i * 0.058, 0.1 + rand() * 0.11, rand() * 0.06)
      beam(p, c, vec(0, 0, 0), tip, 0.017)
      ball(p, c, ...tip.toArray(), 0.02)
      beam(p, c, tip.clone().multiplyScalar(0.52), tip.clone().add(vec(0.043, -0.032, 0.008)), 0.011)
    }
  }
  function fish(p, c) {
    ball(p, c, 0, 0.17, 0, 0.13, 0.08, 0.052)
    put(p, 'pine', c, -0.132, 0.171, 0, 0.073, 0.103, 0.025).rotation.z = -Math.PI / 2
    for (const x of [-0.051, 0.015]) ball(p, milk, x, 0.17, 0, 0.013, 0.081, 0.054)
    for (const z of [-0.04, 0.04]) ball(p, navy, 0.078, 0.184, z, 0.013)
    put(p, 'sail', c, -0.006, 0.249, 0, 0.039, 0.077)
  }
  function submarine(p) {
    ball(p, gold, 0, 0.205, 0, 0.224, 0.134, 0.126)
    block(p, gold, 0, 0.339, 0, 0.128, 0.09, 0.094)
    post(p, milk, 0, 0.415, 0, 0.014, 0.07)
    block(p, rose, 0.022, 0.446, 0, 0.066, 0.026, 0.026)
    for (const x of [-0.095, 0, 0.095]) {
      ball(p, navy, x, 0.204, 0.107, 0.046, 0.046, 0.031)
      ball(p, cyan, x, 0.211, 0.118, 0.033, 0.033, 0.028)
    }
    block(p, rose, -0.228, 0.22, 0, 0.038, 0.172, 0.028)
  }
  function tower(p, height = 0.4, w = 0.157) {
    const c = pick([hue, cyan, rose, '#776aff', gold])
    block(p, pick(['#282756', '#504981', '#262e55']), 0, height / 2, 0, w, height, w)
    for (let i = 1; i < height / 0.035; i++) {
      if (rand() < 0.24) continue
      neon(p, c, 0, 0.035 * i, w * 0.505, w * 0.8, 0.009, 0.005)
      neon(p, c, -w * 0.505, 0.035 * i, 0, 0.005, 0.009, w * 0.81)
    }
    neon(p, c, 0, height, 0, w * 1.05, 0.017, w * 1.05)
    if (rand() > 0.3) {
      post(p, navy, 0, height + 0.052, 0, 0.006, 0.1)
      light(p, rose, 0, height + 0.106, 0, 0.012)
    }
  }
  function probe(p) {
    block(p, milk, 0, 0.122, 0, 0.12, 0.11, 0.1)
    ball(p, gold, 0, 0.137, 0.056, 0.046)
    for (const sign of [-1, 1]) {
      block(p, '#6681ff', sign * 0.156, 0.12, 0, 0.17, 0.022, 0.16)
      for (let i = 0; i < 4; i++)
        neon(p, cyan, sign * (0.08 + i * 0.047), 0.132, 0, 0.005, 0.005, 0.158)
    }
    put(p, 'cone', milk, 0, 0.224, 0, 0.077, 0.067).rotation.z = Math.PI
    post(p, gold, 0, 0.272, 0, 0.008, 0.059)
  }
  function rocket(p) {
    post(p, milk, 0, 0.183, 0, 0.068, 0.22)
    put(p, 'pine', rose, 0, 0.357, 0, 0.07, 0.145)
    ball(p, navy, 0, 0.21, 0.066, 0.04, 0.04, 0.011)
    for (const x of [-0.077, 0.077]) put(p, 'pine', rose, x, 0.12, 0, 0.038, 0.16)
    put(p, 'pine', gold, 0, 0.032, 0, 0.045, 0.153).rotation.x = Math.PI
  }
  function satellite(p, i) {
    if (i === 1) return probe(p)
    if (i === 3) return rocket(p)
    const size = i === 0 ? 0.145 : 0.108
    ball(p, [hue, cyan, '#bdabff', rose, '#ff9739'][i], 0, 0.1, 0, size)
    if (i !== 2) ring(p, i === 0 ? gold : milk, size * 1.55, 0.1).rotation.z = 0.35
    else
      for (let j = 0; j < 7; j++)
        rock(p, '#9275c4', rand() * 0.114 - 0.056, 0.05 + rand() * 0.12, 0.091, 0.023)
  }
  const coords =
    theme === 'orbit'
      ? [
          [-0.37, 0.704],
          [0.623, 0.353],
          [-0.727, -0.012],
          [0.545, -0.56],
          [-0.34, -0.557],
        ]
      : [
          [-0.274, 0.79],
          [0.553, 0.506],
          [-0.742, 0.14],
          [0.573, -0.461],
          [-0.204, -0.321],
        ]
  const sites = world.spots.map((spot, i) => {
    const [x, y] = coords[i],
      n = surface(x + 0.061 * (rand() - 0.5), y + 0.072 * (rand() - 0.5))
    const orbit = theme === 'orbit'
    const base = orbit ? null : land(n, jitter(0.34), jitter(0.29), 1.057)
    const g = mount(n, orbit ? 1.31 : 1.053)
    g.quaternion.slerp(new T.Quaternion().setFromAxisAngle(vec(1, 0, 0), 0.54), i === 0 ? 0.25 : 0.68)
    g.rotateY((rand() - 0.5) * 0.63)
    if (orbit) satellite(g, i)
    if (theme === 'jurassic') {
      if (i === 0) volcano(g)
      if (i === 1 || i === 4)
        dino(
          g,
          i === 1
            ? ['#ea7853', '#d49745', '#ee8252', '#e8804b'][variant]
            : ['#55be70', '#669bd6', '#55be70', '#4dbc9c'][variant],
        )
      if (i === 2) fern(g, 1.62)
      if (i === 3)
        for (let j = 0; j < 4; j++) {
          const [u, v] = polar(j, 4, 0.105)
          ball(g, j % 2 ? milk : '#e1faad', u, 0.095, v, 0.079, 0.116, 0.079)
        }
    }
    if (theme === 'reef') {
      if (i === 0 || i === 3) jelly(g, i === 0 ? '#ff76ba' : cyan)
      if (i === 1 || i === 4) {
        fish(g, i === 1 ? ['#ff8734', '#ff7656', '#cd6cfe', '#ff8734'][variant] : '#f7ce36')
        g.scale.setScalar(1.37)
      }
      if (i === 2) submarine(g)
    }
    if (theme === 'neon') {
      tower(g, jitter(0.38 + variant * 0.033))
      tower(group(g, -0.14, 0, 0), 0.257, 0.087)
      tower(group(g, 0.122, 0, 0.064), 0.187, 0.081)
      if (i % 2 === 0) ring(g, cyan, 0.18, 0.335)
    }
    if (base)
      for (let j = 0; j < 10; j++) {
        const [u, v] = polar(j, 10, 0.225),
          p = base(u, v)
        if (theme === 'reef') coral(p, pick(['#ff546e', '#fda163', '#ab8cff', cyan]))
        else if (theme === 'jurassic' && j % 3 === 0) fern(p, 0.63)
        else if (theme === 'neon') tower(p, 0.055 + 0.118 * rand(), 0.059)
        else rock(p, pick(['#db9965', '#6a8635', '#c4a07e']), 0, 0, 0, 0.052)
      }
    return { n, g }
  })
  if (theme === 'orbit') {
    // A luminous tilted disk around an unlit occluding sphere.
    const belt = group(root)
    belt.rotation.x = 0.24 + variant * 0.04
    belt.rotation.z = (variant % 2 ? 1 : -1) * (0.15 + variant * 0.025)
    for (let i = 0; i < 34; i++) {
      const r = 1.014 + i * 0.014
      ring(
        belt,
        i < 4
          ? '#fff6d7'
          : i % 5 === 0
            ? '#6d2a54'
            : i < 15
              ? '#ffb24b'
              : i < 23
                ? '#fc7038'
                : '#8e3263',
        r,
        (rand() - 0.5) * 0.045,
      )
    }
    for (let i = 0; i < 3; i++) {
      const g = group(root)
      g.rotation.x = 1.55
      ring(g, ['#fff4aa', '#ff8e42', '#bd4b48'][i], 1 + i * 0.013)
    }
    for (let i = 0; i < 450; i++) {
      const [x, z] = polar(i, 450, 1.17 + 0.56 * rand())
      light(belt, i % 3 ? gold : milk, x, (rand() - 0.5) * 0.145, z, 0.003 + rand() * 0.012)
    }
  } else {
    for (let i = 0; i < 57; i++) {
      const n = vec(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize()
      if (sites.some((s) => s.n.distanceTo(n) < 0.38)) continue
      const p = mount(n)
      if (theme === 'reef') {
        if (i % (3 + variant) === 0) fish(p, pick([rose, cyan, gold]))
        else coral(p, pick([rose, cyan, hue]))
      } else if (theme === 'neon') tower(p, jitter(0.195), 0.085)
      else {
        land(n, 0.148, 0.166, 1.04)
        fern(p, 0.87)
      }
    }
    if (theme === 'neon')
      for (let i = 0; i < 5; i++) {
        const g = group(root)
        g.rotation.x = 0.33 + i * 0.71
        g.rotation.z = i * 0.5
        ring(g, i % 2 ? cyan : rose, i === 0 ? 1.28 : 1.01)
        if (!i)
          for (let j = 0; j < 8; j++) {
            const [x, z] = polar(j, 8, 1.28)
            block(g, milk, x, 0, z, 0.16, 0.047, 0.048).rotation.y = -Math.atan2(z, x) - Math.PI / 2
          }
      }
    for (let i = 0; i < 320; i++) {
      const n = vec(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize()
      const p = mount(n, theme === 'reef' ? 1 + rand() * 0.38 : 1.003)
      light(
        p,
        theme === 'reef' ? cyan : theme === 'neon' ? pick([hue, cyan, rose]) : milk,
        0,
        0,
        0,
        rand() * 0.012 + 0.003,
      )
    }
  }
  return sites
}
