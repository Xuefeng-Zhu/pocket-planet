import { classify, look } from './biomes.js'
import orbit from './data/orbit.json'
import neon from './data/neon.json'
import jurassic from './data/jurassic.json'
import reef from './data/reef.json'
import tokyoFood from './data/tokyo-food.json'
import market from './data/market.json'
import fuji from './data/fuji.json'
import kyoto from './data/kyoto.json'
import tokyo from './data/tokyo.json'
import island from './data/island.json'
import sakura from './data/sakura.json'
import alps from './data/alps.json'
import ocean from './data/ocean.json'
import { rng } from './models.js'

const quiz = (question, answers, correct) => ({ kind: 'Quiz', question, answers, correct })
const dial = (question, answers, details) => ({ kind: 'Dial', question, answers, details })
function spot(model, name, info, record, index, activity) {
  return { model, name, info, search: record, source: record.results[index], activity }
}
export const worlds = [
  {
    id: 'japan',
    name: 'Japan in Bloom',
    theme: 'sakura',
    water: '#21bada',
    spots: [
      spot(
        'peak',
        'Mount Fuji',
        'Japan’s tallest peak has inspired pilgrimages, paintings and poetry. How high would you climb to stand on its summit?',
        fuji,
        0,
        { kind: 'Altitude', height: 3776 },
      ),
      spot(
        'pagoda',
        'Kyoto',
        'The five stories of Tō-ji’s wooden pagoda rise 55 meters above Kyoto. On market day, the temple grounds fill with antique clothes, handicrafts and food stalls.',
        kyoto,
        3,
        quiz(
          'When is the Kōbō-san market held?',
          ['Every Sunday', 'The 21st of each month', 'Only in spring'],
          1,
        ),
      ),
      spot(
        'tower',
        'Tokyo Tower',
        'What looks red from the street is actually international orange. The tower pairs it with white for visibility from the air.',
        tokyo,
        2,
        dial(
          'Pick an observation deck',
          ['Main Deck', 'Top Deck'],
          [
            '150 m · The lower of the two viewpoints.',
            '250 m · Originally a platform for antenna maintenance.',
          ],
        ),
      ),
      spot(
        'shrine',
        'Miyajima',
        'The gate of Itsukushima Shrine stands offshore. Change the tide to see why the shrine seems to float.',
        island,
        0,
        dial(
          'Follow the tide',
          ['Low tide', 'High tide'],
          [
            'The water recedes and reveals the beach below the shrine.',
            'Water surrounds the stilts and the shrine appears to float.',
          ],
        ),
      ),
      spot(
        'grove',
        'Sakura',
        'In Japan, spring moves north. Follow the cherry blossoms from subtropical Okinawa to snowy Hokkaido.',
        sakura,
        0,
        dial(
          'Typical first blooms · 2011–19',
          ['Naha', 'Tokyo', 'Sapporo'],
          [
            'Around January 18 · The first flush of pink.',
            'Late March · Blossoms reach the capital.',
            'Around May 3 · Spring reaches the north.',
          ],
        ),
      ),
    ],
  },
  {
    id: 'pacific',
    name: 'Whale Song',
    theme: 'ocean',
    water: '#238ddd',
    spots: [
      spot(
        'whale',
        'Whale Song',
        'Male humpbacks sing long songs on their tropical breeding grounds. Listen to a short narrated story about how songs travel.',
        ocean,
        2,
        { kind: 'Recording' },
      ),
      spot(
        'beacon',
        'Bartlett Cove',
        'A hydrophone anchored in Bartlett Cove lets researchers hear humpbacks on their feeding grounds.',
        ocean,
        1,
        quiz(
          'Since when have researchers there frequently recorded songs?',
          ['1800', '2000', '2020'],
          1,
        ),
      ),
      spot(
        'boat',
        'Feeding Calls',
        'Scientists are testing several ideas about the loud calls humpbacks make when hunting herring.',
        ocean,
        0,
        dial(
          'Explore a hypothesis',
          ['Teamwork', 'Herring', 'Recruitment'],
          [
            'A call could coordinate a group’s next gulp.',
            'A loud call might startle fish into tighter schools.',
            'A call might attract other whales to join the hunt.',
          ],
        ),
      ),
      spot(
        'whale',
        'Listening Range',
        'Under quiet conditions a song can carry far beyond the horizon.',
        ocean,
        2,
        quiz('How far might a whale song be heard?', ['50 miles', '1 mile', '5 miles'], 0),
      ),
      spot(
        'grove',
        'Migration',
        'Songs aren’t limited to tropical waters. Scientists have recorded singing in feeding areas, often around the start of migration.',
        ocean,
        1,
        quiz(
          'Where have researchers recorded songs?',
          ['Only breeding grounds', 'Only feeding grounds', 'Both'],
          2,
        ),
      ),
    ],
  },
  {
    id: 'alps',
    name: 'Alpine Express',
    theme: 'ice',
    water: '#428ccc',
    spots: [
      spot(
        'peak',
        'Matterhorn',
        'The Glacier Express starts in Zermatt at the foot of the Matterhorn. It travels slowly enough to spend a day looking out of the window.',
        alps,
        0,
        quiz('How long is the full trip?', ['Two hours', 'Eight hours', 'Two days'], 1),
      ),
      spot(
        'house',
        'St. Moritz',
        'The panoramic train connects two resort towns across alpine meadows and snow-covered peaks.',
        alps,
        0,
        dial(
          'Follow the route',
          ['Start', 'Middle', 'Finish'],
          [
            'Zermatt · A car-free village.',
            'Andermatt · In the heart of Switzerland.',
            'St. Moritz · The end of the line.',
          ],
        ),
      ),
      spot(
        'peak',
        'Matter Valley',
        'The Matter Valley stretches some 25 kilometers between Zermatt and Stalden. Count the giants above its meadows.',
        alps,
        2,
        quiz('How many peaks here reach 4,000 m?', ['7', '16', '29'], 2),
      ),
      spot(
        'house',
        'Zermatt',
        'Car-free Zermatt is one end of a route built across spectacular terrain. See how engineers made the crossing possible.',
        alps,
        0,
        dial(
          'Along the tracks',
          ['Bridges', 'Tunnels'],
          ['The route crosses 291 bridges.', 'The train passes through 91 tunnels.'],
        ),
      ),
      spot(
        'grove',
        'Andermatt',
        'The train passes through Andermatt on its way between Zermatt and St. Moritz.',
        alps,
        0,
        quiz('Which country are we crossing?', ['Switzerland', 'Italy', 'France'], 0),
      ),
    ],
  },
]
export function fromSearch(name, search) {
  const rand = rng(name)
  const { plan, ...record } = search
  const seen = new Set()
  const spots = plan
    ? plan.spots.map((s) => ({
        ...s,
        generated: true,
        search: record,
        source: record.results[s.source],
        designCost: plan.cost,
      }))
    : record.results.slice(0, 5).map((source, i) => {
        const text = (source.title + ' ' + source.excerpt).toLowerCase()
        const keywords = {
          peak: /mountain|summit|volcano|山/,
          whale: /whale|鲸/,
          boat: /boat|ocean|beach|sea |海/,
          grove: /plant|tree|nature|park|forest|樱/,
          pagoda: /temple|kyoto|pagoda|寺/,
          shrine: /shrine|torii/,
          tower: /city|science|tower|space|科技/,
          beacon: /light|star|sky|astronom/,
        }
        const choices = ['peak', 'tower', 'house', 'grove', 'beacon', 'boat'].filter(
          (k) => !seen.has(k),
        )
        const model =
          Object.keys(keywords).find((k) => !seen.has(k) && keywords[k].test(text)) ||
          choices[Math.floor(rand() * choices.length)]
        seen.add(model)
        const raw = source.title.replace(/^https?:\/\//, '').split(/ [|–—-] /)[0]
        const label = Array.from(raw).slice(0, 19).join('') + (raw.length > 19 ? '…' : '')
        const info =
          source.excerpt.slice(0, 370).replace(/^#+ /, '') + (source.excerpt.length > 370 ? '…' : '')
        const activity = { kind: 'Trail', topic: source.title.slice(0, 75) }
        return { name: label, info, search: record, source, model, activity }
      })
  const color = () => Math.floor(rand() * 360)
  const theme = classify(name, plan?.biome)
  if (theme === 'market')
    spots.forEach((s, i) => {
      s.model = ['bowl', 'stall', 'house', 'stall', 'grove'][i]
    })
  return look({
    id: crypto.randomUUID(),
    name,
    theme,
    spots,
    land: 'hsl(' + color() + ', 55%, 70%)',
    water: 'hsl(' + (175 + Math.floor(rand() * 61)) + ', 70%, 53%)',
  })
}

worlds.push({ ...fromSearch(market.query, market), id: 'market', water: '#5651ac', land: '#dda392' })

worlds.push({ ...fromSearch(tokyoFood.query, tokyoFood), id: 'tokyo' })

for (const [id, data] of Object.entries({ orbit, reef, jurassic, neon }))
  worlds.push({ ...fromSearch(data.query, data), id, edited: data.edited })
