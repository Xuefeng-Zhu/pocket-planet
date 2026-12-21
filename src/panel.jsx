import React, { createContext, useContext, useState } from 'react'
import { createLibrary, defineComponent, Renderer } from '@openuidev/react-lang'
import { z } from 'zod'
import { ArrowUpRight, ArrowRight, Check, RotateCw, AudioLines, Orbit, Compass } from 'lucide-react'

const Visit = createContext(null)
function Quiz({ props: { question, answers, correct } }) {
  const [value, set] = useState(null)
  return (
    <section>
      <h3>{question}</h3>
      {answers.map((a, i) => (
        <button
          className={'answer ' + (value === i ? (i === correct ? 'right' : 'wrong') : '')}
          key={i}
          onClick={() => set(i)}
        >
          {a}
          {value === i && (i === correct ? <Check /> : <RotateCw />)}
        </button>
      ))}
      {value !== null && (
        <p role="status">{value === correct ? 'Exactly right!' : 'Try another answer.'}</p>
      )}
    </section>
  )
}
function Altitude({ props: { height } }) {
  const [n, set] = useState(2400),
    [done, finish] = useState(false)
  return (
    <section>
      <h3>Guess the summit elevation</h3>
      <strong className="reading">{n.toLocaleString('en-US')} m</strong>
      <input
        aria-label="Elevation in meters"
        type="range"
        min={0}
        max="5000"
        value={n}
        onChange={(e) => {
          set(+e.target.value)
          finish(false)
        }}
      />
      {done ? (
        <p role="status">
          The peak is {height.toLocaleString('en-US')} m high.{' '}
          {n === height
            ? 'Spot on!'
            : 'Your guess was ' +
              Math.abs(n - height) +
              ' m ' +
              (n > height ? 'above' : 'below') +
              ' the summit.'}
        </p>
      ) : (
        <button className="answer right" onClick={() => finish(true)}>
          Check my guess <ArrowRight />
        </button>
      )}
    </section>
  )
}
function Dial({ props: { question, answers, details } }) {
  const [index, set] = useState(0)
  return (
    <section>
      <h3>{question}</h3>
      <div className="tabs">
        {answers.map((a, i) => (
          <button key={a} aria-pressed={index === i} onClick={() => set(i)}>
            {a}
          </button>
        ))}
      </div>
      {question === 'Follow the tide' && (
        <div className={'tide t' + index}>
          <i />
          <i />
          <b />
          <em />
        </div>
      )}
      <p>{details[index]}</p>
    </section>
  )
}
function Evidence() {
  const { spot: s } = useContext(Visit)
  return (
    <details>
      <summary>Monid sources &amp; search</summary>
      <p>
        Tavily via Monid · {s.search.date}
        {s.search.cost != null ? ' · $' + s.search.cost : ''}
      </p>
      {s.generated && (
        <p>Gemini · LiteScrape via Monid {s.designCost != null ? ' · $' + s.designCost : ''}</p>
      )}
      <small>{s.search.query}</small>
      {[s.source, ...s.search.results.filter((r) => r.url !== s.source.url)].map((r) => (
        <a key={r.url} href={r.url} rel="noreferrer" target="_blank">
          {r.title} <ArrowUpRight />
        </a>
      ))}
    </details>
  )
}
function Recording() {
  return (
    <section>
      <h3>
        <AudioLines size={18} /> How songs travel
      </h3>
      <audio controls src="/whale.wav" preload="none" aria-label="Whale song story" />
      <small>AI narration · Monid / MiniMax · saved recording</small>
    </section>
  )
}
function Trail() {
  const { spot, branch } = useContext(Visit)
  return (
    <section>
      <h3>Follow this discovery</h3>
      <button className="answer" onClick={() => branch(spot)}>
        <Orbit /> Grow a related planet <ArrowRight />
      </button>
    </section>
  )
}
const leaf = (name, props, component) =>
  defineComponent({ name, props: z.object(props), description: name, component })
const options = { question: z.string(), answers: z.array(z.string()) }
const components = [
  leaf('FieldNote', { index: z.number() }, function Note({ props }) {
    const { spot } = useContext(Visit)
    return (
      <>
        <p className="note">{spot.info}</p>
        <a className="origin" href={spot.source.url} target="_blank" rel="noreferrer">
          <Compass size={15} />
          {new URL(spot.source.url).hostname.replace(/^www\./, '')}
          <ArrowUpRight size={15} />
        </a>
      </>
    )
  }),
  leaf('Quiz', { ...options, correct: z.number() }, Quiz),
  leaf('Altitude', { height: z.number() }, Altitude),
  leaf('Dial', { ...options, details: z.array(z.string()) }, Dial),
  leaf('Recording', { index: z.number() }, Recording),
  leaf('Trail', { index: z.number() }, Trail),
  leaf('Evidence', { index: z.number() }, Evidence),
]
const Guide = leaf(
  'Guide',
  { blocks: z.array(z.union(components.map((c) => c.ref))) },
  ({ props, renderNode }) => <div>{renderNode(props.blocks)}</div>,
)
const library = createLibrary({ root: 'Guide', components: [Guide, ...components] })
// External text stays in context. Only numbered references and local activities enter Lang.
export function compile({ activity: a, first, generated }, index) {
  const args =
    a.kind === 'Quiz'
      ? [a.question, a.answers, a.correct]
      : a.kind === 'Dial'
        ? [a.question, a.answers, a.details]
        : a.kind === 'Altitude'
          ? [a.height]
          : [index]
  const order = first === 'activity' || a.kind === 'Recording' ? 'activity, note' : 'note, activity'
  return [
    'root = Guide([' + order + (generated ? ', trail' : '') + ', refs])',
    'note = FieldNote(' + index + ')',
    'activity = ' + a.kind + '(' + args.map((x) => JSON.stringify(x)).join(', ') + ')',
    'refs = Evidence(' + index + ')',
    ...(generated ? ['trail = Trail(' + index + ')'] : []),
  ].join('\n')
}
export function GuideView({ spot, index, branch }) {
  const code = compile(spot, index)
  return (
    <Visit.Provider value={{ spot, branch }}>
      {spot.generated ? (
        <p className="meta">AI guide · Gemini via Monid · Check facts at the source</p>
      ) : spot.activity.kind === 'Trail' ? (
        <p className="meta">AI guide unavailable · Showing the search excerpt only</p>
      ) : null}
      <Renderer library={library} response={code} isStreaming={false} />
      <details>
        <summary>OpenUI Lang</summary>
        <pre>{code}</pre>
      </details>
    </Visit.Provider>
  )
}
