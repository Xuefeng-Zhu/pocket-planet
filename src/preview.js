import * as T from 'three'
import { build, dispose } from './models.js'
import { useEffect, useState } from 'react'
const cache = new WeakMap()
let renderer
function snapshot(world) {
  if (cache.has(world)) return cache.get(world)
  if (!renderer) {
    renderer = new T.WebGLRenderer({ antialias: true, alpha: true })
    renderer.setSize(384, 384)
  }
  const r = world.theme === 'orbit' ? 1.77 : 1.57
  const camera = new T.OrthographicCamera(-r, r, r, -r, 0.1, 30)
  camera.position.z = 8
  const stage = new T.Scene()
  const key = new T.DirectionalLight(0xffefd9, 2.8)
  key.position.set(-3, 6, 4)
  const { root } = build(world)
  stage.add(root, key, new T.HemisphereLight(0xfffaff, 0xb3bcff, 1.95))
  try {
    renderer.render(stage, camera)
    const url = renderer.domElement.toDataURL()
    cache.set(world, url)
    return url
  } finally {
    dispose(root)
  }
}
export function usePreview(world) {
  const [src, set] = useState(() => cache.get(world))
  useEffect(() => {
    if (cache.has(world)) {
      set(cache.get(world))
      return
    }
    const run = () => {
      try {
        set(snapshot(world))
      } catch {
        set(null)
      }
    }
    if (window.requestIdleCallback) {
      const job = requestIdleCallback(run, { timeout: 1600 })
      return () => cancelIdleCallback(job)
    }
    const job = setTimeout(run, 20)
    return () => clearTimeout(job)
  }, [world])
  return src
}
