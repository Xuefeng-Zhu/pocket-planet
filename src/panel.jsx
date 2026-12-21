import React, { createContext, useContext, useState } from 'react'
import { createLibrary, defineComponent, Renderer } from '@openuidev/react-lang'
import { z } from 'zod'
import { usePreview } from './preview'
import {
  ChevronLeft,
  ChevronRight,
  ArrowUpRight,
  ArrowRight,
  Check,
  RotateCw,
  AudioLines,
  Orbit,
  Compass,
} from 'lucide-react'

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
function Timeline({ props: { question, answers, details } }) {
  const [at, set] = useState(0)
  return (
    <section>
      <small>
        TIME TRAVEL · {at + 1} / {answers.length}
      </small>
      <h3>{question}</h3>
      <div className="time-controls">
        <button aria-label="Earlier" className="round" disabled={!at} onClick={() => set(at - 1)}>
          <ChevronLeft />
        </button>
        <strong>{answers[at]}</strong>
        <button
          aria-label="Later"
          className="round"
          disabled={at === answers.length - 1}
          onClick={() => set(at + 1)}
        >
          <ChevronRight />
        </button>
      </div>
      <input
        type="range"
        min={0}
        max={answers.length - 1}
        value={at}
        aria-label="Time travel"
        aria-valuetext={answers[at]}
        onChange={(e) => set(+e.target.value)}
      />
      <p role="status" key={at} className="phase">
        {details[at]}
      </p>
    </section>
  )
}
function Lab({ props: { question, input, output, rate, unit } }) {
  const [n, set] = useState(3)
  const [factor, change] = useState(1)
  const adjusted = Number((rate * factor).toPrecision(8))
  return (
    <section>
      <small>WHAT-IF LAB · HYPOTHETICAL</small>
      <h3>{question}</h3>
      <div className="measure">
        <b>
          {input} × {n}
        </b>
        <span>
          {output} ·{' '}
          <strong>
            {Number((n * adjusted).toPrecision(8))} {unit}
          </strong>
        </span>
      </div>
      <div className="gauge" aria-hidden="true">
        {Array.from({ length: 12 }, (_, i) => (
          <i className={i < n ? 'on' : ''} key={i} />
        ))}
      </div>
      <input
        type="range"
        aria-label={input}
        min="1"
        max="12"
        value={n}
        onChange={(e) => set(+e.target.value)}
      />
      <div className="tabs">
        {[0.5, 1, 2].map((x) => (
          <button key={x} aria-pressed={x === factor} onClick={() => change(x)}>
            {x === 1 ? 'Base rate' : x === 0.5 ? 'Half rate' : 'Double rate'}
          </button>
        ))}
      </div>
      <p aria-live="polite">
        <small>
          {output} = {input} × {adjusted}
        </small>
      </p>
    </section>
  )
}
const solved = [0, 1, 2, 3, 4, 5, 6, 7, 8]
function scrambled() {
  const result = [...solved]
  for (let i = 8; i > 0; i--) {
    const j = Math.floor(Math.random() * i)
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}
function Puzzle({ props: { question } }) {
  const { world } = useContext(Visit)
  const src = usePreview(world)
  const [pieces, set] = useState(scrambled),
    [first, pick] = useState(null),
    [hint, peek] = useState(false)
  const score = pieces.filter((v, i) => v === i).length
  const won = score === 9
  function tap(i) {
    if (first === null) return pick(i)
    const next = [...pieces]
    ;[next[first], next[i]] = [next[i], next[first]]
    set(next)
    pick(null)
  }
  return (
    <section>
      <small>PLANET PUZZLE · {score} / 9</small>
      <h3>{question}</h3>
      <div className="tiles">
        {(hint ? solved : pieces).map((piece, i) => (
          <button
            key={i}
            aria-label={'Tile ' + (i + 1) + ', piece ' + (piece + 1)}
            disabled={hint || won}
            aria-pressed={first === i}
            onClick={() => tap(i)}
            style={{
              backgroundImage: src ? 'url(' + src + ')' : 'none',
              backgroundPosition: (piece % 3) * 50 + '% ' + Math.floor(piece / 3) * 50 + '%',
            }}
          >
            <span>{piece + 1}</span>
          </button>
        ))}
      </div>
      <p role="status">
        {won
          ? 'Planet restored!'
          : hint
            ? 'This is the finished planet.'
            : 'Tap two tiles to swap them. Put 1–9 in order.'}
      </p>
      <button className="answer" onClick={() => (won ? (set(scrambled()), peek(false)) : peek(!hint))}>
        {won ? 'Shuffle again' : hint ? 'Back to puzzle' : 'Peek at solution'}
      </button>
    </section>
  )
}
function Evidence() {
  const { spot: s, world } = useContext(Visit)
  return (
    <details>
      <summary>{world.shared ? 'Shared sources' : 'Monid sources & search'}</summary>
      <p>
        {world.shared ? 'Shared snapshot' : 'Tavily via Monid'} · {s.search.date}
        {s.search.cost != null ? ' · $' + s.search.cost : ''}
      </p>
      {s.generated && !world.shared && (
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
    const { spot, world } = useContext(Visit)
    return (
      <>
        <p className="note">{spot.info}</p>
        <a className="origin" href={spot.source.url} target="_blank" rel="noreferrer">
          <Compass size={15} />
          {new URL(spot.source.url).hostname.replace(/^www\./, '')}
          <ArrowUpRight size={15} />
        </a>
        {world.id === 'orbit' && props.index === 1 && (
          <a
            className="origin"
            href="https://science.nasa.gov/universe/black-holes/anatomy/"
            target="_blank"
            rel="noreferrer"
          >
            NASA · Anatomy of a black hole <ArrowUpRight size={15} />
          </a>
        )}
      </>
    )
  }),
  leaf('Quiz', { ...options, correct: z.number() }, Quiz),
  leaf('Altitude', { height: z.number() }, Altitude),
  leaf('Dial', { ...options, details: z.array(z.string()) }, Dial),
  leaf('Timeline', { ...options, details: z.array(z.string()) }, Timeline),
  leaf(
    'Lab',
    { question: z.string(), input: z.string(), output: z.string(), rate: z.number(), unit: z.string() },
    Lab,
  ),
  leaf('Puzzle', { question: z.string() }, Puzzle),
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
// Serialize validated activity arguments as data. Source excerpts stay in context.
export function compile({ activity: a, first, generated, fallback }, index) {
  const branch = generated || fallback
  const args =
    a.kind === 'Quiz'
      ? [a.question, a.answers, a.correct]
      : a.kind === 'Lab'
        ? [a.question, a.input, a.output, a.rate, a.unit]
        : a.kind === 'Puzzle'
          ? [a.question]
          : a.kind === 'Dial' || a.kind === 'Timeline'
            ? [a.question, a.answers, a.details]
            : a.kind === 'Altitude'
              ? [a.height]
              : [index]
  const order = first === 'activity' || a.kind === 'Recording' ? 'activity, note' : 'note, activity'
  return [
    'root = Guide([' + order + (branch ? ', trail' : '') + ', refs])',
    'note = FieldNote(' + index + ')',
    'activity = ' + a.kind + '(' + args.map((x) => JSON.stringify(x)).join(', ') + ')',
    'refs = Evidence(' + index + ')',
    ...(branch ? ['trail = Trail(' + index + ')'] : []),
  ].join('\n')
}
export function GuideView({ world, spot, index, branch }) {
  const code = compile(spot, index)
  return (
    <Visit.Provider value={{ spot, branch, world }}>
      {world.shared ? (
        <p className="meta">Shared by another explorer · Check facts and links before opening.</p>
      ) : spot.generated ? (
        <p className="meta">
          {world.edited ? 'Edited AI guide' : 'AI guide'} · Gemini via Monid · Check facts at the source
        </p>
      ) : spot.activity.kind === 'Trail' ? (
        <p className="meta">AI guide unavailable · Showing the search excerpt only</p>
      ) : null}
      {spot.fallback && (
        <p className="meta">AI guide unavailable · Local activities with search excerpts</p>
      )}
      <Renderer library={library} response={code} isStreaming={false} />
      <details>
        <summary>OpenUI Lang</summary>
        <pre>{code}</pre>
      </details>
    </Visit.Provider>
  )
}
