import { getLanguage } from './locale-state.mjs'
const cache = new Map()
const pending = new Map()
const receivers = new Map()
const catalogueRevision = '31406a7f38010799'
let catalogue
const isRecord = (value) => typeof value === 'object' && value !== null
const listOf = (value) => (Array.isArray(value) ? value : [])
const keyOf = (key) =>
  (typeof key === 'string' ? key : '')
    .toUpperCase()
    .replace(/\.(?:H3M|VMAP)$/, '')
const isText = (value) => typeof value === 'string'
function storeCatalogue(data) {
  if (!isRecord(data)) return false
  const shared = listOf(data.images)
  const previews = isRecord(data.previews) ? data.previews : {}
  for (const [path, images] of Object.entries(previews)) {
    const key = keyOf(path)
    if (cache.has(key)) continue
    const decoded = listOf(images)
      .map((image) => (typeof image === 'number' ? shared[image] : image))
      .filter(isText)
    cache.set(key, decoded)
  }
  return true
}
async function loadCatalogue() {
  const url = new URL('./scenario-previews.json', import.meta.url)
  url.search = new URL(import.meta.url).search
  url.searchParams.set('catalogue', catalogueRevision)
  try {
    const response = await fetch(url)
    return response.ok && storeCatalogue(await response.json())
  } catch {
    return false
  }
}
export function warmScenarioPreviews() {
  catalogue ||= loadCatalogue()
  return catalogue
}
function receivePreview(event) {
  if (!(event instanceof CustomEvent)) return
  const detail = event.detail
  if (!isRecord(detail)) return
  const key = keyOf(detail.key)
  const images = listOf(detail.images).filter(isText)
  cache.set(key, images)
  receivers.get(key)?.(images)
  receivers.delete(key)
  pending.delete(key)
}
if (typeof window !== 'undefined') {
  window.addEventListener('goonk-map-preview', receivePreview)
  void warmScenarioPreviews()
}
export async function scenarioPreview(path, { catalogueOnly = false } = {}) {
  const name = path || ''
  const key = keyOf(name)
  if (!key) return []
  await warmScenarioPreviews()
  const known = cache.get(key)
  if (known) return known
  if (catalogueOnly) return []
  const waiting = pending.get(key)
  if (waiting) return waiting
  const engine = globalThis.Module
  if (!engine?._vcmiMobilePreviewMap) return []
  const promise = new Promise((resolve) => {
    receivers.set(key, resolve)
  })
  pending.set(key, promise)
  const size = engine.lengthBytesUTF8(name) + 1
  const pointer = engine._malloc(size)
  try {
    engine.stringToUTF8(name, pointer, size)
    engine._vcmiMobilePreviewMap(pointer)
  } finally {
    engine._free(pointer)
  }
  return promise
}
const translateText = (french, english) =>
  getLanguage() === 'fr' ? french : english
function showImages(image, [first]) {
  if (first !== undefined) {
    image.src = first
    image.alt = translateText(
      'Aperçu du terrain de la carte',
      'Map terrain preview',
    )
    image.dataset.previewReady = 'true'
    return
  }
  const error = translateText('Aperçu indisponible', 'Preview unavailable')
  image.title = error
  image.alt = error
  const copy = image
    .closest('[data-choice-value]')
    ?.querySelector('.lobby-choice-copy')
  if (copy instanceof HTMLElement) copy.dataset.previewError = error
}
export function showScenarioPreview(image, path, options) {
  if (!image || image.dataset.previewPath === path) return
  image.dataset.previewPath = path || ''
  image.classList.add('scenario-terrain-preview')
  image.loading = 'lazy'
  image.decoding = 'async'
  delete image.dataset.previewReady
  image.src = new URL('./h3-theme/adventure-map.svg', import.meta.url).href
  image.alt = translateText('Aperçu de la carte', 'Map preview')
  if (!path) return
  void scenarioPreview(path, options).then((images) => {
    if (image.dataset.previewPath === path) showImages(image, images)
  })
}
