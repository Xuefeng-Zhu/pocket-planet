import { setTimeout as pause } from 'node:timers/promises'
import { isDeepStrictEqual } from 'node:util'

const tool = { provider: 'tavily', endpoint: '/search' }
export const price = 0.008
const rate = { type: 'PER_CALL', amount: { value: price, currency: 'USD' } }
const expected = {
  type: 'TIERED',
  amount: rate.amount,
  default: rate,
  tiers: [{ label: 'Advanced search depth', when: { search_depth: 'advanced' }, price: rate }],
}
export function checkPrice(data) {
  if (
    data.provider !== tool.provider ||
    data.endpoint !== tool.endpoint ||
    !(isDeepStrictEqual(data.price, expected) || isDeepStrictEqual(data.price, rate))
  )
    throw Error('Monid tool or price changed. Review before running.')
}

export async function request(path, body) {
  const key = process.env.MONID_API_KEY?.trim()
  if (!key) throw Error('Monid is not connected.')
  const res = await fetch('https://api.monid.ai/v1/' + path, {
    method: body ? 'POST' : 'GET',
    redirect: 'error',
    signal: AbortSignal.timeout(65000),
    headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
  })
  if (!res.ok) throw Error('Monid HTTP ' + res.status)
  return res.json()
}

export function cleanResults(rows) {
  const results = []
  for (const row of rows || []) {
    if (typeof row?.content !== 'string' || typeof row.title !== 'string') continue
    if (!URL.canParse(row.url)) continue
    const url = new URL(row.url)
    if (
      url.protocol !== 'https:' ||
      url.username ||
      url.password ||
      url.href.length > 1500 ||
      results.some((x) => x.url === url.href)
    )
      continue
    const excerpt = row.content.replace(/\s+/g, ' ').trim().slice(0, 680)
    if (excerpt.length > 20)
      results.push({ title: row.title.trim().slice(0, 140) || url.hostname, url: url.href, excerpt })
  }
  if (!results.length) throw Error('No readable sources returned.')
  return results.slice(0, 5)
}

export async function search(query, domains, call = request) {
  const info = await call('inspect', tool)
  checkPrice(info)
  const body = { query, search_depth: 'basic', max_results: 5 }
  if (domains) body.include_domains = domains
  let run = await call('run', { ...tool, input: { body }, maxCost: price })
  const id = run.runId
  for (let n = 0; n < 20; n++) {
    if (!/^[a-zA-Z0-9]{1,64}$/.test(id || '') || run.runId !== id) throw Error('Invalid Monid receipt.')
    checkPrice(run)
    if (run.status === 'COMPLETED' && run.providerResponse?.httpStatus === 200) {
      const actual = run.billing?.actualCost
      const cost =
        actual?.unit === 'MICRO_DOLLAR' && actual.currency === 'USD'
          ? actual.value / 1e6
          : run.cost?.currency === 'USD'
            ? run.cost.value
            : null
      if (cost != null && (!Number.isFinite(cost) || cost > price || cost < 0))
        throw Error('Unexpected charge. Check Monid billing.')
      return {
        query,
        date: new Date().toISOString().slice(0, 10),
        cost,
        results: cleanResults(run.output?.results),
      }
    }
    if (!['READY', 'RUNNING'].includes(run.status)) throw Error('Search failed.')
    await pause(1200)
    run = await call('runs/' + id)
  }
  throw Error('Search timed out. Check Monid before retrying.')
}
