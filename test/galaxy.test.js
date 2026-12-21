import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { classify, look } from '../src/biomes.js'
import { build, dispose } from '../src/models.js'
import { encode, decode } from '../src/share.js'
import { parseDesign } from '../server/designer.js'

const fixture = (id) =>
  JSON.parse(readFileSync(new URL('../src/data/' + id + '.json', import.meta.url)))
for (const [id, topic] of Object.entries({
  orbit: '黑洞',
  reef: '深海',
  jurassic: '恐龙世界',
  neon: '赛博朋克',
})) {
  test(id + ' supports five activities and five selectable landmarks', () => {
    const record = fixture(id)
    assert.equal(classify(topic), id)
    assert.equal(classify(record.query), id)
    const spots = parseDesign(JSON.stringify(record.plan), record.results.length)
    assert.deepEqual(spots.map((s) => s.activity.kind).sort(), [
      'Dial',
      'Lab',
      'Puzzle',
      'Quiz',
      'Timeline',
    ])
    assert.ok(spots.every((s) => s.clue))
    const { root, anchors, flags } = build(look({ name: record.query, spots }))
    assert.equal(flags.length, 5)
    assert.equal(anchors.length, 5)
    assert(anchors.every((a) => a.z > 0 && a.length() > 1))
    for (const m of root.children.filter((c) => c.isInstancedMesh))
      assert(m.instanceMatrix.array.every(Number.isFinite))
    dispose(root)
  })
}
test('snapshots carry only the public guide and reconstruct the same source references', async () => {
  const { plan, ...search } = fixture('reef')
  const w = {
    name: '海底旅行 🌊',
    theme: 'reef',
    spots: plan.spots.map((s) => ({
      ...s,
      search: { ...search, token: 'ignored' },
      generated: true,
      source: search.results[s.source],
    })),
  }
  const out = await decode(await encode(w))
  assert.deepEqual(out, {
    query: w.name,
    results: search.results,
    date: search.date,
    plan: { biome: 'reef', spots: plan.spots },
  })
  w.spots[0].generated = false
  assert.equal((await decode(await encode(w))).plan, null)
})
test('invalid source indexes, malformed payloads and oversized expansions fail closed', async () => {
  const packed = (x) => gzipSync(JSON.stringify(x)).toString('base64url')
  const record = fixture('orbit')
  await assert.rejects(decode('%'))
  await assert.rejects(decode(packed('x'.repeat(90000))))
  record.plan.spots[0].source = 18
  await assert.rejects(decode(packed(record)))
  record.plan.spots[0].source = 0
  record.results[0].url = 'http://example.org'
  await assert.rejects(decode(packed(record)))
})
import { fieldTrip } from '../src/field-trip.js'
test('a missing guide gets five locally playable stops without inventing facts', () => {
  const { results } = fixture('orbit')
  const activities = results.map((s, i) => fieldTrip('orbit', i, s))
  assert.equal(new Set(activities.map((s) => s.activity.kind)).size, 5)
  assert.ok(activities.every((s) => s.clue && s.fallback && !s.generated))
})
