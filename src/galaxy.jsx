import React, { useState, useEffect } from 'react'
import { Star, ChevronLeft, ChevronRight, Copy, Check, Share2, Search } from 'lucide-react'
import { usePreview } from './preview'
import { encode } from './share'

function Destination({ w, current, favorite, visits, choose, i }) {
  const image = usePreview(w)
  return (
    <button
      className="destination"
      aria-current={current ? 'location' : undefined}
      onClick={() => choose(w.id)}
      style={{ '--delay': -i * 0.62 + 's' }}
    >
      <span className="orb" style={{ '--water': w.water }}>
        {image && <img alt="" src={image} />}
      </span>
      <strong>{w.name}</strong>
      <small>
        {favorite && <Star fill="currentColor" />}
        {current ? 'Here · ' : ''}
        {visits} / {w.spots.length}
      </small>
    </button>
  )
}

export function Galaxy({ created, worlds, world, progress, stars, choose }) {
  const [query, set] = useState(''),
    [only, filter] = useState(false),
    [page, turn] = useState(0)
  const items = [...created, ...worlds].filter(
    (w) => (!only || stars.includes(w.id)) && w.name.toLowerCase().includes(query.trim().toLowerCase()),
  )
  const pages = Math.ceil(items.length / 9)
  return (
    <>
      <div className="filters">
        <label>
          <Search size={17} />
          <input
            aria-label="Find a planet"
            placeholder="Find a planet"
            value={query}
            onChange={(e) => {
              set(e.target.value)
              turn(0)
            }}
          />
        </label>
        <button
          className="soft"
          aria-pressed={only}
          onClick={() => {
            filter(!only)
            turn(0)
          }}
        >
          <Star fill={only ? 'currentColor' : 'none'} />
          Favorites
        </button>
      </div>
      <div className="star-map">
        {items.slice(page * 9, page * 9 + 9).map((w, i) => (
          <Destination
            key={w.id}
            {...{ w, i, choose }}
            current={w === world}
            favorite={stars.includes(w.id)}
            visits={progress[w.id]?.length || 0}
          />
        ))}
        {!items.length && (
          <p>{only && !query ? 'Tap the star on a planet to save it here.' : 'No matching planets.'}</p>
        )}
      </div>
      {pages > 1 && (
        <div className="pagination">
          <button
            className="round"
            aria-label="Previous page"
            disabled={!page}
            onClick={() => turn(page - 1)}
          >
            <ChevronLeft />
          </button>
          {page + 1} / {pages}
          <button
            className="round"
            aria-label="Next page"
            disabled={page + 1 === pages}
            onClick={() => turn(page + 1)}
          >
            <ChevronRight />
          </button>
        </div>
      )}
    </>
  )
}
export function Share({ world, builtin }) {
  const [link, set] = useState(''),
    [message, say] = useState('')
  useEffect(() => {
    let live = true
    async function make() {
      const hash = builtin ? world.id : 'visit=' + (await encode(world))
      if (live) set(location.origin + location.pathname + '#' + hash)
    }
    make().catch(() => {
      if (live) say('Could not make a link in this browser.')
    })
    return () => {
      live = false
    }
  }, [world, builtin])
  return (
    <>
      <p>
        Anyone with this link can explore {world.name} for free.{' '}
        {builtin ? '' : 'The link contains the topic, activities and public sources. '}Your progress
        stays on this device.
      </p>
      {link && (
        <>
          <input
            className="share-url"
            aria-label="Planet link"
            value={link}
            readOnly
            onFocus={(e) => e.target.select()}
          />
          <button
            className="primary wide"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(link)
                say('Link copied')
              } catch {
                say('Select and copy the link above.')
              }
            }}
          >
            {message === 'Link copied' ? <Check /> : <Copy />} Copy link
          </button>
          {navigator.share && (
            <button
              className="soft wide"
              onClick={() =>
                navigator.share({ title: world.name, url: link }).catch((e) => {
                  if (e.name !== 'AbortError') say('Use Copy link instead.')
                })
              }
            >
              <Share2 />
              Share via…
            </button>
          )}
        </>
      )}
      <p className="meta" role="status">
        {message}
      </p>
    </>
  )
}
