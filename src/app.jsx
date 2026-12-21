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
  Landmark,
  Orbit,
  Star,
  Share2,
  Trophy,
  Map,
  Rocket,
  Satellite,
  Moon,
  Sun,
  Fish,
  Shell,
  Anchor,
  Building2,
  Cpu,
  TrainFront,
  Leaf,
  Egg,
  Bone,
  Mountain,
  Footprints,
  Ship,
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
  Globe2,
} from 'lucide-react'
import { worlds, fromSearch } from './worlds'
import { scene, sky } from './scene'
import { GuideView } from './panel'
import '@fontsource-variable/nunito'
import '@fontsource-variable/dm-sans'
import './style.css'
import './galaxy.css'
import { Galaxy, Share } from './galaxy'
import { decode } from './share'
import { look, kits } from './biomes'
import { rng } from './models'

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
const symbols = {
  orbit: Orbit,
  probe: Satellite,
  moon: Moon,
  rocket: Rocket,
  sun: Sun,
  shell: Shell,
  fish: Fish,
  sub: Ship,
  anchor: Anchor,
  waves: Waves,
  volcano: Mountain,
  dino: Footprints,
  leaf: Leaf,
  egg: Egg,
  bone: Bone,
  city: Building2,
  tower: Building2,
  radio: RadioTower,
  train: TrainFront,
  chip: Cpu,
}
function symbol(world, i) {
  const spot = world.spots[i]
  return (
    symbols[kits[world.theme]?.icons[i]] ||
    (world.theme === 'ice' && spot.model === 'grove' ? TreePine : icons[spot.model])
  )
}
function order(world) {
  const r = rng(world.name + 'hunt')
  const remaining = world.spots.map((_, i) => i)
  const picks = []
  while (remaining.length) picks.push(remaining.splice(Math.floor(r() * remaining.length), 1)[0])
  return picks
}
function clue(s) {
  if (s.clue) return s.clue
  const hint = s.info.replaceAll(s.name, '…')
  return hint.length > 106 ? hint.slice(0, 105) + '…' : hint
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
  const latest = useRef(open)
  latest.current = open
  const [fallback, setFallback] = useState(false)
  useEffect(() => {
    try {
      const view = scene(node.current, world, pins.current, (i) => latest.current(i))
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
        const Icon = symbol(world, i)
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
function Modal({ title, close, children, icon, wide = false }) {
  const ref = useRef(null)
  useEffect(() => {
    const el = ref.current
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      className={wide ? 'galaxy' : ''}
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
  const [created, saveCreated] = useState(() => read('worlds', []).map(look))
  const [guest, receive] = useState(null)
  const [stars, setStars] = useState(() => read('favorites', []))
  const [hunt, play] = useState(false)
  const [scores, score] = useState(() => read('hunt', {}))
  const [miss, wrong] = useState(false)
  const all = [...worlds, ...created]
  const [id, select] = useState(() => location.hash.slice(1) || read('last', 'japan'))
  const world = guest || all.find((w) => w.id === id) || all[0]
  const favorite = stars.includes(world.id)
  const count = scores[world.id] || 0
  const won = count === world.spots.length
  const target = order(world)[count]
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
  function bookmark() {
    if (guest) {
      const next = [guest, ...created]
      if (!store('worlds', next)) return notify('Storage full. Keep your link to return.')
      saveCreated(next)
      store('progress', progress)
      store('hunt', scores)
      choose(guest.id)
    }
    const next = favorite ? stars.filter((k) => k !== world.id) : [world.id, ...stars]
    setStars(next)
    if (!store('favorites', next)) notify('Storage unavailable. Saved for this session.')
    else notify(favorite ? 'Removed from favorites' : 'Saved to favorites')
  }
  function updateHunt(n) {
    const next = { ...scores, [world.id]: n }
    score(next)
    if (!guest) store('hunt', next)
  }
  function start() {
    if (won) updateHunt(0)
    wrong(false)
    play(true)
    ctrl('home')
  }
  function ctrl(a) {
    controller.current?.control(a)
  }
  useEffect(() => {
    let generation = 0
    async function visit() {
      const version = ++generation
      const hash = location.hash.slice(1)
      play(false)
      setModal(null)
      receive(null)
      if (!hash.startsWith('visit=')) {
        if (hash) select(hash)
        return
      }
      try {
        const data = await decode(hash.slice(6))
        if (version !== generation) return
        receive({ ...fromSearch(data.query, data), shared: true })
        notify('Shared planet · Star to save in your galaxy')
      } catch {
        if (version === generation) notify('Invalid or incomplete planet link')
      }
    }
    visit()
    addEventListener('hashchange', visit)
    return () => {
      generation++
      removeEventListener('hashchange', visit)
    }
  }, [])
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
    if (hunt) {
      if (i !== target) {
        wrong(true)
        return
      }
      wrong(false)
      updateHunt(count + 1)
      if (count + 1 === world.spots.length) {
        play(false)
        setModal('treasure')
      }
    } else setModal(i)
    saveProgress((prev) => {
      const updated = { ...prev, [world.id]: [...new Set([...(prev[world.id] || []), i])] }
      if (!guest) store('progress', updated)
      return updated
    })
  }
  function choose(id) {
    receive(null)
    play(false)
    select(id)
    store('last', id)
    setModal(null)
    history.replaceState(null, '', '#' + id)
  }
  function step(n) {
    if (guest) return choose(all[n < 0 ? all.length - 1 : 0].id)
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
          <button
            className="soft"
            aria-label="Galaxy"
            title="Galaxy"
            onClick={() => setModal('collection')}
          >
            <Orbit />
            <span>Galaxy</span>
          </button>
          <button className="primary" aria-label="New planet" onClick={() => prepare()}>
            <Plus />
            <span>New planet</span>
          </button>
        </nav>
      </header>
      <Planet key={world.id} {...{ world, visited, open, controller }} />
      <footer>
        <div className="tools">
          <button
            className="round"
            aria-label={favorite ? 'Unfavorite' : 'Favorite'}
            aria-pressed={favorite}
            title={guest ? 'Save to galaxy' : 'Favorite'}
            onClick={bookmark}
          >
            <Star fill={favorite ? 'currentColor' : 'none'} />
          </button>
          <button
            className="round"
            aria-label="Share planet"
            title="Share planet"
            onClick={() => setModal('share')}
          >
            <Share2 />
          </button>
          {!hunt && (
            <button
              className="soft hunt-btn"
              aria-label="Treasure hunt"
              title="Treasure hunt"
              onClick={start}
            >
              {won ? <Trophy /> : <Map />}
              <span>{won ? 'Play again' : 'Hunt'}</span>
            </button>
          )}
        </div>
        {hunt ? (
          <div className="clue" role="status">
            <div>
              <b>
                {miss ? 'Try another pin' : 'Find the landmark'} · {count + 1} / {world.spots.length}
              </b>
              <br />
              {clue(world.spots[target])}
            </div>
            <button className="round" aria-label="Pause hunt" onClick={() => play(false)}>
              <X />
            </button>
          </div>
        ) : (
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
                {won && <Trophy color="var(--sun)" />}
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
        )}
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
          wide
          title="My galaxy"
          icon={
            <>
              <Orbit />
              {all.length} planets · Select a world to travel
            </>
          }
          close={close}
        >
          <Galaxy {...{ created, worlds, world, progress, stars, choose }} />
        </Modal>
      )}
      {modal === 'share' && (
        <Modal
          title="Share planet"
          icon={
            <>
              <Share2 />
              {world.name}
            </>
          }
          close={close}
        >
          <Share world={world} builtin={worlds.includes(world)} />
        </Modal>
      )}
      {modal === 'treasure' && (
        <Modal
          title="Treasure found!"
          icon={
            <>
              <Trophy /> {world.name}
            </>
          }
          close={close}
        >
          <p>
            You followed all {count} clues and collected every flag. Take your expedition postcard home.
          </p>
          {controller.current && (
            <button className="primary wide" onClick={() => controller.current.save(visited)}>
              <Download />
              Save postcard
            </button>
          )}
          <button className="soft wide" onClick={() => setModal('collection')}>
            <Orbit />
            Explore the galaxy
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
              {React.createElement(symbol(world, i), { color: colors[i] })}
              {s.name}
              {visited.includes(i) ? <Check /> : <ChevronRight />}
            </button>
          ))}
          {controller.current && (
            <button className="primary wide" onClick={() => controller.current.save(visited)}>
              <Download /> Save postcard
            </button>
          )}
          <button className="soft wide" onClick={() => setModal('share')}>
            <Share2 />
            Share planet
          </button>
          <p className="meta">
            OpenUI · {world.shared ? 'Shared snapshot' : 'Monid / Tavily'} · Illustrative world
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
              {[
                'Black holes',
                'Deep sea life',
                'Age of dinosaurs',
                'Cyberpunk cities',
                'Tokyo street food',
              ].map((s) => (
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
              {React.createElement(symbol(world, modal), { color: colors[modal] })}
              {world.name} · {Number(modal) + 1}/{world.spots.length}
            </>
          }
        >
          <GuideView
            key={world.id + modal}
            world={world}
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
