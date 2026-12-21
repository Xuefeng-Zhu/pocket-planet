// Compose locally from the actual WebGL frame. No network calls or third-party images.
export function postcard(world, visited, renderer, scene, camera) {
  const paper = document.createElement('canvas')
  paper.width = 1440
  paper.height = 1440
  const ctx = paper.getContext('2d')
  const glow = ctx.createRadialGradient(720, 660, 40, 720, 680, 1000)
  glow.addColorStop(0, '#514289')
  glow.addColorStop(0.7, '#161838')
  glow.addColorStop(1, '#090a23')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, 1440, 1440)
  ctx.fillStyle = 'white'
  for (let i = 0; i < 900; i++) {
    ctx.globalAlpha = 0.2 + (i % 7) / 10
    ctx.beginPath()
    ctx.arc(
      720 + Math.sin(i * 1.7) * 732,
      720 + Math.cos(i * 85.56) * 720,
      0.9 + (i % 5) / 4,
      0,
      Math.PI * 2,
    )
    ctx.fill()
  }
  ctx.globalAlpha = 1
  const view = camera.clone()
  const render = renderer.domElement
  const prev = renderer.getSize({ set: (x, y) => [x, y] })
  const ratio = renderer.getPixelRatio()
  try {
    view.left = view.bottom = -1.95
    view.right = view.top = 1.95
    view.updateProjectionMatrix()
    renderer.setPixelRatio(1)
    renderer.setSize(1440, 1440, false)
    renderer.render(scene, view)
    ctx.drawImage(render, 0, -50)
  } finally {
    renderer.setPixelRatio(ratio)
    renderer.setSize(...prev)
    renderer.render(scene, camera)
  }
  ctx.textAlign = 'center'
  ctx.fillStyle = '#ffda83'
  ctx.font = '900 38px "Nunito Variable",sans-serif'
  ctx.fillText('✦   P O C K E T   P L A N E T   ✦', 720, 90)
  ctx.fillStyle = '#fffaff'
  ctx.font = '900 85px "Nunito Variable",sans-serif'
  ctx.fillText(world.name, 720, 1270, 1300)
  ctx.font = '600 32px "DM Sans Variable",sans-serif'
  ctx.fillStyle = '#d0cdea'
  const names = world.spots.filter((s, i) => visited.includes(i)).map((s) => s.name)
  ctx.fillText(names.length ? names.join('  ·  ') : 'A miniature world to explore', 720, 1350, 1320)
  const link = document.createElement('a')
  link.href = paper.toDataURL('image/png')
  link.download = 'Pocket Planet - ' + world.name.replace(/[^\p{L}\p{N} -]+/gu, '') + '.png'
  link.click()
}
