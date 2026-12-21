import { search } from '../server/monid.js'
import { design } from '../server/designer.js'

// Per warm instance. An entry represents a generation attempt, including interrupted runs.
const attempts = new Map()
const minute = 60_000

async function explore(topic) {
  const record = await search(topic)
  const plan = await design(record).catch(() => null)
  return { ...record, plan }
}

export default async function generate(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  if (
    req.method !== 'POST' ||
    !req.headers.host ||
    req.headers.origin !== 'https://' + req.headers.host ||
    req.headers['content-type'] !== 'application/json'
  )
    return res.status(403).json({ error: 'Use the planet builder on this site.' })
  if (!process.env.MONID_API_KEY?.trim())
    return res.status(503).json({ error: 'New planets are temporarily unavailable.' })
  const topic = req.body?.query
  if (typeof topic !== 'string' || !topic.trim() || topic.length > 60)
    return res.status(400).json({ error: 'Enter a short topic.' })

  const now = Date.now()
  const ip = req.headers['x-real-ip'] || req.socket?.remoteAddress
  let recent = 0
  for (const [id, entry] of attempts) {
    if (now - entry.start >= 60 * minute) attempts.delete(id)
    else if (entry.ip === ip && now - entry.start < minute) recent++
  }
  const id = JSON.stringify([ip, topic.trim().toLowerCase()])
  let entry = attempts.get(id)
  if (!entry) {
    if (recent >= 6 || attempts.size >= 100)
      return res
        .status(429)
        .json({ error: 'Generation limit reached. Try again later or open a saved planet.' })
    entry = { ip, start: now, result: explore(topic.trim()) }
    attempts.set(id, entry)
  }
  try {
    return res.json(await entry.result)
  } catch {
    return res
      .status(502)
      .json({ error: 'Could not create this planet. Try another topic or open a saved planet.' })
  }
}
