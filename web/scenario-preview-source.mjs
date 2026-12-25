import { createStateStore } from './engine/state-store.mjs'
import { scenarioPreview } from './scenario-preview.mjs'
const WAITING = { status: 'waiting' }
const MISSING = { status: 'missing' }
export function createPreviewSource(path, options) {
  const store = createStateStore(WAITING)
  async function load() {
    const [source] = await scenarioPreview(path, options)
    store.publish(source === undefined ? MISSING : { status: 'ready', source })
  }
  function subscribe(listener) {
    if (store.read().status !== 'ready') {
      void load()
    }
    return store.subscribe(listener)
  }
  return { read: store.read, subscribe }
}
const catalogueSources = new Map()
const engineSources = new Map()
export function previewSource(path, { catalogueOnly = false } = {}) {
  const sources = catalogueOnly ? catalogueSources : engineSources
  const known = sources.get(path)
  if (known) {
    return known
  }
  const created = createPreviewSource(path, { catalogueOnly })
  sources.set(path, created)
  return created
}
