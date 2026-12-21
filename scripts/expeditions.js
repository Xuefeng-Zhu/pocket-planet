// Optional paid captures. Keep earlier search receipts if the design provider needs a retry.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { search } from '../server/monid.js'
import { design } from '../server/designer.js'
for (const [id, query] of Object.entries({
  orbit: 'Black holes',
  reef: 'Deep sea life',
  jurassic: 'Age of dinosaurs',
  neon: 'Cyberpunk cities',
})) {
  const file = 'src/data/' + id + '.json'
  try {
    const data = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : await search(query)
    if (data.plan) continue
    writeFileSync(file, JSON.stringify(data, null, 2) + '\n')
    console.log(query, data.cost, data.results.length)
    data.plan = await design(data)
    console.log(
      id,
      data.plan.cost,
      data.plan.biome,
      data.plan.spots.map((s) => s.activity.kind),
    )
    writeFileSync(file, JSON.stringify(data, null, 2) + '\n')
  } catch (e) {
    console.log(id, e instanceof SyntaxError ? 'Invalid JSON' : e.message.slice(0, 60))
    if (e.message.includes('price')) break
  }
}
