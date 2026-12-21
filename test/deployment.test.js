import { test } from 'node:test'
import assert from 'node:assert/strict'
import generate from '../api/search.js'
import status from '../api/status.js'
import { readFileSync } from 'node:fs'
const run = JSON.parse(readFileSync(new URL('../src/data/tokyo-food.json', import.meta.url)))
const req = {
  headers: {
    host: 'test.local',
    origin: 'https://test.local',
    'content-type': 'application/json',
  },
  method: 'POST',
  body: { query: run.query },
}
function reply() {
  return {
    setHeader() {},
    status(n) {
      this.code = n
      return this
    },
    json(v) {
      this.code ??= 200
      this.body = v
    },
  }
}
function useKey(t, key) {
  const previous = process.env.MONID_API_KEY
  t.after(() => {
    if (previous === undefined) delete process.env.MONID_API_KEY
    else process.env.MONID_API_KEY = previous
  })
  if (key) process.env.MONID_API_KEY = key
  else delete process.env.MONID_API_KEY
}

test('missing server key disables generation even with a visitor header', async (t) => {
  useKey(t)
  const res = reply()
  status(req, res)
  assert.deepEqual(res.body, { enabled: false, price: '0.00815' })
  await generate({ ...req, headers: { ...req.headers, 'x-planet': 'ignored' } }, res)
  assert.equal(res.code, 503)
})

test('invalid topics, cross-origin requests and GETs never spend', async (t) => {
  useKey(t, 'test-only')
  const fetch = t.mock.method(globalThis, 'fetch', async () => {
    throw Error()
  })
  for (const [params, code] of [
    [{ method: 'GET' }, 403],
    [{ headers: { ...req.headers, origin: 'https://other.test' } }, 403],
    [{ body: { query: ' ' } }, 400],
    [{ body: { query: 'a'.repeat(61) } }, 400],
  ]) {
    const res = reply()
    await generate({ ...req, ...params }, res)
    assert.equal(res.code, code)
  }
  assert.equal(fetch.mock.callCount(), 0)
})

test('anonymous generation uses only the server key and merges repeated requests', async (t) => {
  const key = 'dummy-test-only'
  useKey(t, key)
  const info = reply()
  status(req, info)
  assert.deepEqual(info.body, { enabled: true, price: '0.00815' })
  const calls = []
  t.mock.method(globalThis, 'fetch', async (url, opts) => {
    assert.equal(opts.headers.Authorization, 'Bearer ' + key)
    const { provider, endpoint } = JSON.parse(opts.body)
    calls.push(url)
    const isSearch = provider === 'tavily'
    const price = {
      type: 'PER_CALL',
      amount: { currency: 'USD', value: isSearch ? 0.008 : 0.00015 },
    }
    const output = isSearch
      ? { results: run.results.map((x) => ({ ...x, content: x.excerpt })) }
      : { text: JSON.stringify(run.plan) }
    return Response.json({
      price,
      provider,
      endpoint,
      status: 'COMPLETED',
      providerResponse: { httpStatus: 200 },
      runId: 'demo',
      output,
    })
  })
  const res = reply()
  const duplicate = reply()
  await Promise.all([
    generate(req, res),
    generate({ ...req, headers: { ...req.headers, 'x-planet': 'ignored' } }, duplicate),
  ])
  assert.deepEqual(res.body, duplicate.body)
  await generate(req, reply())
  assert.equal(res.code, 200)
  assert.equal(res.body.plan.spots.length, 5)
  assert.equal(JSON.stringify(res.body).includes(key), false)
  assert.deepEqual(
    calls,
    ['inspect', 'run', 'inspect', 'run'].map((k) => 'https://api.monid.ai/v1/' + k),
  )
})

test('limits paid attempts by IP, caches failures and hides upstream errors', async (t) => {
  useKey(t, 'test-only')
  const fetch = t.mock.method(globalThis, 'fetch', async () => {
    throw Error('sensitive detail')
  })
  async function attempt(ip, i) {
    const res = reply()
    await generate(
      { ...req, headers: { ...req.headers, 'x-real-ip': ip }, body: { query: 'topic ' + i } },
      res,
    )
    assert.ok(!res.body.error.includes('sensitive detail'))
    return res.code
  }
  for (let i = 0; i < 6; i++) assert.equal(await attempt('192.0.2.1', i), 502)
  assert.equal(await attempt('192.0.2.1', 1), 502)
  assert.equal(await attempt('192.0.2.1', 6), 429)
  assert.equal(await attempt('192.0.2.2', 6), 502)
  assert.equal(fetch.mock.callCount(), 7)
})

test('a failed guide keeps search excerpts and a repeat does not buy another search', async (t) => {
  useKey(t, 'test-only')
  const calls = []
  t.mock.method(globalThis, 'fetch', async (url, opts) => {
    const { provider, endpoint } = JSON.parse(opts.body)
    calls.push([provider, url.split('/').pop()])
    if (provider === 'litescrape') throw Error('unavailable')
    return Response.json({
      provider,
      endpoint,
      status: 'COMPLETED',
      runId: 'fallback',
      price: { type: 'PER_CALL', amount: { currency: 'USD', value: 0.008 } },
      providerResponse: { httpStatus: 200 },
      output: { results: run.results.map((x) => ({ ...x, content: x.excerpt })) },
    })
  })
  for (const query of ['Example planet', ' example PLANET ']) {
    const res = reply()
    await generate({ ...req, body: { query } }, res)
    assert.equal(res.code, 200)
    assert.equal(res.body.plan, null)
    assert.equal(res.body.results.length, run.results.length)
  }
  assert.deepEqual(calls, [
    ['tavily', 'inspect'],
    ['tavily', 'run'],
    ['litescrape', 'inspect'],
  ])
})
