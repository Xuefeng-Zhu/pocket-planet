import { search } from '../server/monid.js'
import { writeFileSync, existsSync } from 'node:fs'
const jobs = {
  fuji: ['Mount Fuji volcano altitude sacred mountain Japan', ['japan.travel', 'whc.unesco.org']],
  kyoto: [
    'Kyoto Toji temple five storied pagoda height Kyoto Japan',
    ['japan.travel', 'kyoto.travel', 'japan-guide.com'],
  ],
  tokyo: [
    'Tokyo Tower height colors observation deck Japan',
    ['japan.travel', 'tokyotower.co.jp', 'japan-guide.com'],
  ],
  island: ['Miyajima Itsukushima floating torii gate tide shrine', ['japan.travel', 'japan-guide.com']],
  sakura: ['Japan cherry blossom hanami picnics sakura seasons', ['japan.travel', 'japan-guide.com']],
  alps: [
    'Swiss Alps Matterhorn mountains Zermatt Glacier Express chalets lakes travel stories',
    ['myswitzerland.com', 'zermatt.swiss', 'glacierexpress.ch'],
  ],
  ocean: [
    'Humpback whale migration songs feeding Pacific ocean facts',
    ['fisheries.noaa.gov', 'nps.gov', 'ocean.si.edu'],
  ],
}
for (const [name, args] of Object.entries(jobs)) {
  const dest = 'src/data/' + name + '.json'
  if (existsSync(dest)) continue
  const data = await search(...args)
  writeFileSync(dest, JSON.stringify(data, null, 2) + '\n')
  console.log(
    name,
    data.cost,
    data.results.map((x) => x.title.slice(0, 36)),
  )
}
