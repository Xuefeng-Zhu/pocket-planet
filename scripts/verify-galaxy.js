import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const base = process.argv[2] || 'http://127.0.0.1:4197/'
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
const errors = []
function observe(p) {
  p.setDefaultTimeout(8000)
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text().slice(0, 130))
  })
}
try {
  const p = await browser.newPage({ viewport: { width: 1180, height: 800 } })
  observe(p)
  const button = (name) => p.getByRole('button', { name, exact: true })
  const click = (name) => button(name).click()
  const shot = async (name) => {
    await p.waitForTimeout(850)
    await p.screenshot({ path: join(tmpdir(), 'pocket-' + name + '.jpg'), quality: 84 })
  }
  for (const k of ['orbit', 'reef', 'jurassic', 'neon']) {
    await p.goto(base + '#' + k)
    await p.locator('.planet canvas').waitFor()
    await shot(k)
    console.log(k, await p.locator('.pin:visible').count())
    assert.equal(await p.locator('.pin:visible').count(), 5)
  }
  await click('Favorite')
  await click('Galaxy')
  await p.locator('.orb img').nth(8).waitFor()
  await shot('galaxy')
  await click('Favorites')
  assert.equal(await p.locator('.destination').count(), 1)
  await p.locator('.destination').click()
  await p.setViewportSize({ width: 390, height: 844 })
  await shot('mobile')
  await click('Galaxy')
  await shot('small-galaxy')
  await p.locator('.destination').filter({ hasText: 'Black holes' }).click()
  await shot('small-orbit')
  await click('Singularity Core')
  const txt = await p.locator('.phase').innerText()
  await click('Later')
  assert.notEqual(await p.locator('.phase').innerText(), txt)
  await click('Close')
  await click('Mass Scales')
  const n = await p.locator('.measure strong').textContent()
  await p.locator('input[type=range]').press('ArrowRight')
  assert.notEqual(await p.locator('.measure strong').textContent(), n)
  await click('Double rate')
  assert.equal((await p.locator('.measure strong').textContent()).trim(), '48')
  await click('Close')
  await click('Event Horizon')
  await shot('puzzle')
  const tiles = p.locator('.tiles button')
  for (let i = 0; i < 9; i++) {
    const j = (await tiles.allTextContents()).indexOf(String(i + 1))
    if (i !== j) {
      await tiles.nth(i).click()
      await tiles.nth(j).click()
    }
  }
  await p.getByText('Planet restored!').waitFor()
  await click('Close')
  await click('Treasure hunt')
  await shot('hunt')
  const data = JSON.parse(readFileSync('src/data/orbit.json'))
  for (let i = 0; i < 5; i++) {
    const hint = await p.locator('.clue').innerText()
    const target = data.plan.spots.find((s) => hint.includes(s.clue))
    assert(target)
    if (i === 0) await click(data.plan.spots.find((s) => s !== target).name)
    await click(target.name)
  }
  await p.getByText('Treasure found!').waitFor()
  await click('Close')
  console.log('activities ok')
  // Replay a saved Monid response to test an unsaved topic without buying a search.
  let calls = 0
  await p.route('**/api/status', (r) => r.fulfill({ json: { enabled: true } }))
  await p.route('**/api/search', (r) => {
    calls++
    return r.fulfill({ json: { ...data, query: r.request().postDataJSON().query } })
  })
  await p.reload()
  await click('New planet')
  await p.locator('#topic').fill('Black holes · 黑洞探险')
  await click('Create planet')
  await p.getByRole('heading', { name: 'Black holes · 黑洞探险' }).waitFor()
  await click('Event Horizon')
  await click('Close')
  await click('Share planet')
  const url = await p.getByLabel('Planet link').inputValue()
  assert(url.includes('#visit='))
  const guest = await browser.newPage()
  observe(guest)
  await guest.route('**/api/search', (r) => {
    calls++
    return r.abort()
  })
  await guest.goto(url)
  await guest.getByRole('heading', { name: 'Black holes · 黑洞探险' }).waitFor()
  assert.equal(await guest.locator('.found').count(), 0)
  await guest.getByRole('button', { name: 'Favorite', exact: true }).click()
  await guest.reload()
  await guest.getByRole('heading', { name: 'Black holes · 黑洞探险' }).waitFor()
  await guest.getByRole('button', { name: 'Event Horizon' }).click()
  await guest.locator('.tiles').waitFor()
  console.log('snapshot ok', url.length, 'characters', calls, 'mock requests')
  assert.equal(calls, 1)
  await p.unroute('**/api/search')
  await p.route('**/api/search', (r) =>
    r.fulfill({ json: { ...data, query: 'Deep sea signals', plan: null } }),
  )
  await click('Close')
  await click('New planet')
  await p.locator('#topic').fill('Deep sea signals')
  await click('Create planet')
  await p.getByRole('heading', { name: 'Deep sea signals' }).waitFor()
  await p.locator('.pin').first().click()
  await p.locator('.tiles').waitFor()
  await p.getByText(/Local activities/).waitFor()
  console.log('fallback ok')
  assert.deepEqual(errors, [])
} catch (e) {
  console.error(errors)
  throw e
} finally {
  await browser.close()
}
