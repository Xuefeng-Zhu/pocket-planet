import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { search, cleanResults, price } from '../server/monid.js'
import { parseDesign, design, designPrice } from '../server/designer.js'
import { build } from '../src/models.js'
const market = JSON.parse(readFileSync(new URL('../src/data/market.json', import.meta.url)))
const tool = {
  provider: 'tavily',
  endpoint: '/search',
  price: { type: 'PER_CALL', amount: { currency: 'USD', value: price } },
}
const receipt = { runId: 'AB12', status: 'COMPLETED', providerResponse: { httpStatus: 200 } }
test('basic search sends a single bounded run and reads reported settlement', async () => {
  const calls = []
  const data = await search('tea', undefined, async (p, v) => {
    calls.push(p)
    if (p === 'inspect') return tool
    assert.equal(v.maxCost, price)
    assert.deepEqual(v.input.body, { search_depth: 'basic', max_results: 5, query: 'tea' })
    return {
      ...tool,
      ...receipt,
      output: {
        results: [
          { title: 'Tea', url: 'https://example.org/', content: 'A small tasting room for tea.' },
        ],
      },
      billing: { actualCost: { value: 8000, currency: 'USD', unit: 'MICRO_DOLLAR' } },
    }
  })
  assert.deepEqual(calls, ['inspect', 'run'])
  assert.equal(data.cost, 0.008)
  assert.equal(data.results.length, 1)
})
test('a changed price stops before purchase', async () => {
  const calls = []
  await assert.rejects(
    search('water', null, async (p) => {
      calls.push(p)
      return { ...tool, price: { ...tool.price, flatFee: 1 } }
    }),
    /price/,
  )
  assert.deepEqual(calls, ['inspect'])
})
test('source links must be HTTPS with no credentials and unique', () => {
  const rows = [
    'javascript:alert(1)',
    'http://test.com',
    'https://test.com',
    'https://test.com/',
    'https://user@test.com',
  ].map((url) => ({ url, title: 'Test', content: 'A search result that is long enough.' }))
  assert.deepEqual(
    cleanResults(rows).map((x) => x.url),
    ['https://test.com/'],
  )
})
test('plan uses the correct tool and accepts real Chinese model output', async () => {
  const meta = {
    provider: 'litescrape',
    endpoint: '/google/gemini',
    price: { type: 'PER_CALL', amount: { currency: 'USD', value: designPrice } },
  }
  const output = await design(market, async (p, v) => {
    if (p === 'inspect') return meta
    assert.equal(v.maxCost, 0.00015)
    assert.ok(v.input.queryParams.prompt.includes(market.query))
    return { ...meta, ...receipt, output: { text: JSON.stringify(market.plan) } }
  })
  assert.deepEqual(output.spots, market.plan.spots)
})
test('trailing commas repaired outside strings, invalid references and activities rejected', () => {
  const spot = market.plan.spots[0]
  const read = (s) => parseDesign(JSON.stringify({ spots: [s] }).replace(']}]}', ']},]}'), 1)
  assert.equal(read({ ...spot, name: 'A,]' })[0].name, 'A,]')
  assert.throws(() => read({ ...spot, source: 9 }))
  assert.throws(() => read({ ...spot, model: 'outside' }))
  assert.throws(() =>
    read({ ...spot, activity: { kind: 'Quiz', question: 'A?', answers: ['a', 'b'], correct: 7 } }),
  )
  assert.throws(() =>
    read({
      ...spot,
      activity: { kind: 'Dial', question: 'A?', answers: ['a', 'b'], details: ['1', '2', '3'] },
    }),
  )
})
test('anchors and exploration flags track every site', () => {
  const { anchors, flags, root } = build({
    name: 'Japan',
    theme: 'sakura',
    spots: ['peak', 'pagoda', 'tower', 'shrine', 'grove'].map((model) => ({ model })),
  })
  assert.equal(anchors.length, 5)
  assert.equal(flags.length, 5)
  assert.ok(anchors.every((a) => a.length() > 1))
  assert.ok(root.children.length < 60)
  for (const mesh of root.children.filter((m) => m.isInstancedMesh))
    assert.ok(mesh.instanceMatrix.array.every(Number.isFinite))
})
