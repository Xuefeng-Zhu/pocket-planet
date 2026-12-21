import { search } from '../server/monid.js'
import { design } from '../server/designer.js'

// Optional live smoke test. The topic is sent to both providers.
const topic = process.argv.slice(2).join(' ').trim()
if (!topic) throw Error('Pass a topic to run a paid Monid test.')
const data = await search(topic)
console.log('Tavily USD', data.cost)
const plan = await design(data)
console.log('Gemini via LiteScrape USD', plan.cost)
console.table(
  plan.spots.map((s) => ({
    name: s.name,
    activity: s.activity.kind,
    source: data.results[s.source].url,
  })),
)
