import React, { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Download,
  Store,
  Soup,
  Check,
  ChevronLeft,
  ChevronRight,
  Compass,
  Flower2,
  Hand,
  Landmark,
  Layers,
  Minus,
  MountainSnow,
  Plus,
  RadioTower,
  RotateCcw,
  Sailboat,
  Sparkles,
  TreePine,
  Volume2,
  VolumeX,
  Waves,
  X,
  House,
  Sunset,
  LoaderCircle,
  Copy,
  Globe2,
} from 'lucide-react'
import { worlds, fromSearch } from './worlds'
import { scene, sky } from './scene'
import { GuideView } from './panel'
import '@fontsource-variable/nunito'
import '@fontsource-variable/dm-sans'
import './style.css'

const icons = {
  stall: Store,
  bowl: Soup,
  pagoda: Landmark,
  peak: MountainSnow,
  shrine: Sunset,
  grove: Flower2,
  tower: RadioTower,
  beacon: Compass,
  boat: Sailboat,
  house: House,
  whale: Waves,
}
const colors = ['#91ccff', '#ff956d', '#ffcc66', '#68dfc4', '#ff94bc']
function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem('pocket:' + key)) ?? fallback
  } catch {
    return fallback
  }
}
function store(key, data) {
  try {
    localStorage.setItem('pocket:' + key, JSON.stringify(data))
    return true
  } catch {
    return false
  }
}
function spaceAudio() {
  const ctx = new AudioContext()
  const gain = ctx.createGain()
  gain.gain.value = 0.0001
  gain.gain.exponentialRampToValueAtTime(0.045, ctx.currentTime + 1)
  gain.connect(ctx.destination)
  function play() {
    const f = [196, 246.94, 293.66, 369.99, 440, 587.33, 739.99][Math.floor(Math.random() * 7)]
    const osc = ctx.createOscillator(),
      v = ctx.createGain(),
      at = ctx.currentTime
    osc.frequency.value = f
    v.gain.setValueAtTime(0.0001, at)
    v.gain.exponentialRampToValueAtTime(0.55, at + 0.36)
    v.gain.exponentialRampToValueAtTime(0.0001, at + 5)
    osc.connect(v).connect(gain)
    osc.start()
    osc.stop(at + 5.1)
  }
  play()
  const timer = setInterval(play, 1450)
  return () => {
    clearInterval(timer)
    ctx.close()
  }
}
function Planet({ world, visited, open, controller }) {
  const node = useRef(null),
    pins = useRef([]),
    model = useRef(null)
  const [fallback, setFallback] = useState(false)
  useEffect(() => {
    try {
      const view = scene(node.current, world, pins.current, open)
      model.current = view
      controller.current = view
      return () => {
        view.destroy()
        controller.current = null
      }
    } catch (e) {
      console.error(e)
      setFallback(true)
    }
  }, [world])
  useEffect(() => {
    model.current?.visit(visited)
  }, [visited])
  return (
    <div
      className={'planet ' + (fallback ? 'fallback' : '')}
      ref={node}
      role="group"
      aria-label={world.name + ' interactive globe'}
    >
      {fallback && <p>3D unavailable. Explore the sites below.</p>}
      {world.spots.map((spot, i) => {
        const Icon = world.theme === 'ice' && spot.model === 'grove' ? TreePine : icons[spot.model]
        return (
          <button
            key={i}
            ref={(el) => (pins.current[i] = el)}
            style={{ '--tone': colors[i] }}
            className="pin"
            onClick={() => open(i)}
          >
            <span className="stem" />
            <span className="bubble">
              {visited.includes(i) ? <Check /> : <Icon />}
              {spot.name}
            </span>
          </button>
        )
      })}
    </div>
  )
}
function Modal({ title, close, children, icon }) {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="sheet">
        <button className="round close" aria-label="Close" onClick={close}>
          <X />
        </button>
        <div className="kicker">{icon}</div>
        <h2>{title}</h2>
        {children}
      </div>
    </dialog>
  )
}
function App() {
  const canvas = useRef(),
    controller = useRef(),
    audio = useRef()
  const [created, saveCreated] = useState(() => read('worlds', []))
  const all = [...worlds, ...created]
  const [id, select] = useState(() => location.hash.slice(1) || read('last', 'japan'))
  const world = all.find((w) => w.id === id) || all[0]
  const [progress, saveProgress] = useState(() => read('progress', {}))
  const visited = progress[world.id] || []
  const [modal, setModal] = useState(null),
    [sound, setSound] = useState(false)
  const [name, setName] = useState(''),
    [status, connect] = useState(null),
    [busy, setBusy] = useState(false),
    [error, fail] = useState('')
  const savedTopic = all.find((w) => w.name.toLowerCase() === name.trim().toLowerCase())
  const [toast, notify] = useState('')
  const index = all.indexOf(world),
    spot = world.spots[modal]
  const close = () => {
    if (!busy) setModal(null)
  }
  function ctrl(a) {
    controller.current?.control(a)
  }
  useEffect(() => sky(canvas.current), [])
  useEffect(() => {
    fetch('/api/status')
      .then((r) => r.json())
      .then(connect)
      .catch(() => connect({ enabled: false }))
    const handle = (e) => {
      if (document.querySelector('dialog[open]')) return
      const action = {
        ArrowLeft: 'left',
        ArrowRight: 'right',
        ArrowUp: 'up',
        ArrowDown: 'down',
        Home: 'home',
        '+': 'in',
        '=': 'in',
        '-': 'out',
      }[e.key]
      if (action) {
        e.preventDefault()
        ctrl(action)
      }
    }
    addEventListener('keydown', handle)
    return () => removeEventListener('keydown', handle)
  }, [])
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => notify(''), 3400)
      return () => clearTimeout(timer)
    }
  }, [toast])
  function open(i) {
    document.querySelector('dialog')?.scrollTo(0, 0)
    setModal(i)
    saveProgress((prev) => {
      const updated = { ...prev, [world.id]: [...new Set([...(prev[world.id] || []), i])] }
      store('progress', updated)
      return updated
    })
  }
  function choose(id) {
    select(id)
    store('last', id)
    setModal(null)
    history.replaceState(null, '', '#' + id)
  }
  function step(n) {
    choose(all[(index + n + all.length) % all.length].id)
  }
  function prepare(topic = '') {
    fail('')
    setName(topic.slice(0, 60))
    setModal('create')
  }
  async function create(e) {
    e.preventDefault()
    const query = name.trim()
    if (!query || busy) return
    const existing = all.find((p) => p.name.toLowerCase() === query.toLowerCase())
    if (existing) {
      choose(existing.id)
      return
    }
    fail('')
    setBusy(true)
    try {
      const res = await fetch('/api/search', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(status?.token ? { 'X-Planet': status.token } : {}),
        },
        body: JSON.stringify({ query }),
      })
      const search = await res.json()
      if (!res.ok) throw Error(search.error)
      const planet = fromSearch(query, search)
      const next = [planet, ...created]
      saveCreated(next)
      if (!store('worlds', next)) notify('Storage full. This planet is available for this session.')
      choose(planet.id)
    } catch (e) {
      fail(e.message)
    } finally {
      setBusy(false)
    }
  }
  async function share() {
    const url = new URL(location.href)
    url.hash = world.id
    try {
      const copy = !worlds.includes(world)
        ? [world.name, ...world.spots.map((s) => s.name + ' · ' + s.source.url)].join('\n')
        : url.href
      await navigator.clipboard.writeText(copy)
      notify(!worlds.includes(world) ? 'Discovery links copied' : 'Planet link copied')
    } catch {
      notify('Clipboard unavailable')
    }
  }
  const completed = visited.length === world.spots.length
  return (
    <main>
      <canvas className="sky" ref={canvas} />
      <div className="saturn" />
      <div className="moon" />
      <header>
        <div className="brand">
          <img src="/planet.svg" alt="" />
          Pocket Planet
        </div>
        <nav>
          <button
            className="round sound"
            aria-label={sound ? 'Mute music' : 'Play music'}
            aria-pressed={sound}
            onClick={() => {
              if (sound) audio.current?.()
              else audio.current = spaceAudio()
              setSound(!sound)
            }}
          >
            {sound ? <Volume2 /> : <VolumeX />}
          </button>
          <button className="soft" aria-label="My planets" onClick={() => setModal('collection')}>
            <Layers />
            <span>My planets</span>
          </button>
          <button className="primary" aria-label="New planet" onClick={() => prepare()}>
            <Plus />
            <span>New planet</span>
          </button>
        </nav>
      </header>
      <Planet key={world.id} {...{ world, visited, open, controller }} />
      <footer>
        <div className="hint">
          <Hand /> Drag to rotate
        </div>
        <div className="picker">
          <button className="round" aria-label="Previous planet" onClick={() => step(-1)}>
            <ChevronLeft />
          </button>
          <div className="caption">
            <h1>{world.name}</h1>
            <button
              title="View discoveries and save a postcard"
              className="progress"
              onClick={() => setModal('spots')}
            >
              <span className="dots">
                {world.spots.map((s, i) => (
                  <i key={i} className={visited.includes(i) ? 'found' : ''} />
                ))}
              </span>
              {completed
                ? 'All discovered'
                : visited.length + ' / ' + world.spots.length + ' discovered'}
            </button>
          </div>
          <button className="round" aria-label="Next planet" onClick={() => step(1)}>
            <ChevronRight />
          </button>
        </div>
        <div className="controls">
          <button aria-label="Zoom out" onClick={() => ctrl('out')}>
            <Minus />
          </button>
          <button aria-label="Zoom in" onClick={() => ctrl('in')}>
            <Plus />
          </button>
          <button aria-label="Reset view" onClick={() => ctrl('home')}>
            <RotateCcw />
          </button>
        </div>
      </footer>
      {modal === 'collection' && (
        <Modal
          title="My planets"
          icon={
            <>
              <Layers /> Collection
            </>
          }
          close={close}
        >
          {all.map((w) => (
            <button className="row" key={w.id} onClick={() => choose(w.id)}>
              <i style={{ backgroundColor: w.water }} />
              {w.name}
              <small>
                {progress[w.id]?.length || 0}/{w.spots.length}
              </small>
              {world === w ? <Check /> : <ChevronRight />}
            </button>
          ))}
          <button className="primary wide" onClick={() => prepare()}>
            <Plus /> New planet
          </button>
        </Modal>
      )}
      {modal === 'spots' && (
        <Modal
          title={world.name}
          close={close}
          icon={
            <>
              <Compass /> {visited.length} of {world.spots.length} discovered
            </>
          }
        >
          {world.spots.map((s, i) => (
            <button className="row" key={i} onClick={() => open(i)}>
              {React.createElement(icons[s.model], { color: colors[i] })}
              {s.name}
              {visited.includes(i) ? <Check /> : <ChevronRight />}
            </button>
          ))}
          {controller.current && (
            <button className="primary wide" onClick={() => controller.current.save(visited)}>
              <Download /> Save postcard
            </button>
          )}
          <button
            className="soft wide"
            onClick={async () => {
              setModal(null)
              await share()
            }}
          >
            <Copy />
            {!worlds.includes(world) ? 'Copy discovery links' : 'Copy planet link'}
          </button>
          <p className="meta">
            OpenUI · Monid / Tavily {!worlds.includes(world) ? 'search' : 'saved search'} · Illustrative
            world
          </p>
        </Modal>
      )}
      {modal === 'create' && (
        <Modal
          title="New planet"
          close={close}
          icon={
            <>
              <Sparkles /> Planet builder
            </>
          }
        >
          <form onSubmit={create}>
            <label htmlFor="topic">What would you like to explore?</label>
            <input
              id="topic"
              value={name}
              disabled={busy}
              maxLength="60"
              placeholder="Icelandic waterfalls"
              onChange={(e) => setName(e.target.value)}
            />
            <div className="chips">
              {['Tokyo street food', 'Japan in Bloom', 'Whale Song'].map((s) => (
                <button type="button" key={s} disabled={busy} onClick={() => setName(s)}>
                  {s}
                </button>
              ))}
            </div>
            {savedTopic ? (
              <p>Saved planet · Open for free, with no new Monid requests.</p>
            ) : status?.enabled ? (
              <p>
                {status.token ? `Estimated Monid cost: $${status.price}. ` : 'Free for visitors. '}
                Monid sends your topic to Tavily and the results to Gemini via LiteScrape. OpenUI turns
                the discoveries into interactive guides.
              </p>
            ) : (
              <p>
                {status
                  ? 'New planets are temporarily unavailable. You can still explore saved planets.'
                  : 'Checking Monid connection…'}
              </p>
            )}
            {error && <p role="alert">{error}</p>}
            <button
              disabled={(!status?.enabled && !savedTopic) || busy || !name.trim()}
              className="primary wide"
            >
              {busy ? (
                <>
                  <LoaderCircle className="spin" /> Exploring with Monid…
                </>
              ) : (
                <>
                  <Globe2 /> {savedTopic ? 'Open saved planet' : 'Create planet'}
                </>
              )}
            </button>
          </form>
        </Modal>
      )}
      {spot && (
        <Modal
          title={spot.name}
          close={close}
          icon={
            <>
              {React.createElement(icons[spot.model], { color: colors[modal] })}
              {world.name} · {Number(modal) + 1}/{world.spots.length}
            </>
          }
        >
          <GuideView
            key={world.id + modal}
            spot={spot}
            index={modal}
            branch={(s) => prepare(s.activity.topic || s.name + ' · ' + world.name)}
          />
          {completed && modal === world.spots.length - 1 ? (
            <button className="primary wide" onClick={() => setModal('spots')}>
              <Download /> View planet &amp; postcard
            </button>
          ) : (
            <button className="primary wide" onClick={() => open((modal + 1) % world.spots.length)}>
              Next discovery <ChevronRight />
            </button>
          )}
        </Modal>
      )}
      {toast && (
        <div role="status" className="toast">
          {toast}
        </div>
      )}
    </main>
  )
}
createRoot(document.getElementById('root')).render(<App />)
