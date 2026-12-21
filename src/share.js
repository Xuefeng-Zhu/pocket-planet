import { z } from 'zod'
import { item, biome } from '../server/guide.js'

const source = z.object({
  title: z.string().min(1).max(140),
  url: z
    .string()
    .max(1500)
    .refine((s) => {
      if (!URL.canParse(s)) return false
      const u = new URL(s)
      return u.protocol === 'https:' && !u.username && !u.password
    }),
  excerpt: z.string().max(680),
})
const snapshot = z
  .object({
    query: z.string().trim().min(1).max(60),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    results: z.array(source).min(1).max(5),
    plan: z.object({ biome, spots: z.array(item).min(1).max(5) }).nullable(),
  })
  .refine((x) => !x.plan || x.plan.spots.every((s) => s.source < x.results.length))
const limit = 48000
async function transform(bytes, codec) {
  const reader = new Blob([bytes]).stream().pipeThrough(codec).getReader()
  const buffer = new Uint8Array(limit)
  let n = 0
  while (true) {
    const { done, value } = await reader.read()
    if (done) return buffer.slice(0, n)
    if (n + value.length > limit) {
      await reader.cancel()
      throw Error('Oversized planet')
    }
    buffer.set(value, n)
    n += value.length
  }
}
export async function encode(world) {
  const record = world.spots[0].search
  const plan = world.spots[0].generated
    ? {
        biome: world.theme,
        spots: world.spots.map((s) => ({
          ...s,
          source: record.results.findIndex((r) => r.url === s.source.url),
        })),
      }
    : null
  const bytes = new TextEncoder().encode(
    JSON.stringify(snapshot.parse({ ...record, query: world.name, plan })),
  )
  if (bytes.length > limit) throw Error('Oversized planet')
  const data = await transform(bytes, new CompressionStream('gzip'))
  return btoa(String.fromCharCode(...data))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '')
}
export async function decode(payload) {
  if (payload.length > 64000 || !/^[-_a-zA-Z0-9]+$/.test(payload)) throw Error('Invalid link')
  const bytes = Uint8Array.from(atob(payload.replaceAll('-', '+').replaceAll('_', '/')), (c) =>
    c.charCodeAt(0),
  )
  const data = await transform(bytes, new DecompressionStream('gzip'))
  return snapshot.parse(JSON.parse(new TextDecoder().decode(data)))
}
