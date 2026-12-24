import { readFileSync } from 'node:fs'
import { createRandom } from '../inputs.mjs'
import { settle, stubGlobals } from '../virtual-clock.mjs'

const catalogue = JSON.parse(
  readFileSync(
    new URL('../../../../../web/scenario-previews.json', import.meta.url),
  ),
)
const names = [
  'maps/arrogance.h3m',
  'maps/one.vmap',
  'MAPS/ONE.H3M',
  'maps/two.h3m',
  'maps/three.h3m.vmap',
  '.h3m',
  '',
  null,
  undefined,
]
const answers = [
  () => ({ ok: true, json: async () => catalogue }),
  () => ({
    ok: true,
    json: async () => ({
      images: ['data:shared'],
      previews: { 'MAPS/ONE': [0, 'data:own'], 'maps/two.vmap': [] },
    }),
  }),
  () => ({ ok: true, json: async () => ({}) }),
  () => ({ ok: true, json: async () => null }),
  () => ({ ok: false, json: async () => catalogue }),
  () => ({
    ok: true,
    json: async () => {
      throw new SyntaxError('Unreadable')
    },
  }),
  () => {
    throw new TypeError('Failed to fetch')
  },
]
const localeKey = Symbol.for('heroes-goonk.locale-session')
let copies = 0

class PlainElement {}

const withoutFolder = (address) =>
  String(address)
    .replace(/^file:.*\/web\//, 'web/')
    .replace(/copy=\d+/, 'copy')

function createImage(random, journal) {
  const copy = Object.assign(new PlainElement(), { dataset: {} })
  const card = {
    querySelector: (selector) => {
      journal.push(['copy', selector])
      return random.next(3) ? copy : null
    },
  }
  const image = {
    dataset: {},
    classList: { add: (name) => journal.push(['class', name]) },
    closest: (selector) => {
      journal.push(['closest', selector])
      return random.next(3) ? card : null
    },
  }
  return { image, copy }
}

function createEngine(random, journal) {
  const kind = random.next(4)
  if (kind === 0) return undefined
  if (kind === 1) return {}
  return {
    lengthBytesUTF8: (text) => text.length,
    _malloc: (size) => {
      journal.push(['malloc', size])
      return 64
    },
    stringToUTF8: (...values) => journal.push(['write', ...values]),
    _free: (pointer) => journal.push(['free', pointer]),
    _vcmiMobilePreviewMap: (pointer) => {
      journal.push(['request', pointer])
      if (!random.next(8)) throw new Error('Engine stopped')
    },
  }
}

async function play(address, seed) {
  const random = createRandom(seed)
  const { next, pick } = random
  const journal = []
  const listeners = new Map()
  const browser = next(8) > 0
  const restore = stubGlobals({
    window: browser
      ? { addEventListener: (name, listener) => listeners.set(name, listener) }
      : undefined,
    HTMLElement: PlainElement,
    document: { documentElement: {} },
    Module: createEngine(random, journal),
    fetch: async (url) => {
      journal.push(['fetch', withoutFolder(url)])
      return pick(answers)()
    },
  })
  try {
    const fresh = await import(`${address}?copy=${++copies}&version=4`)
    globalThis[localeKey].language = pick(['en', 'fr'])
    const { image, copy } = createImage(random, journal)
    const note = (kind) => (value) => journal.push([kind, value])
    const steps = [
      () => {
        const options = pick([undefined, {}, { catalogueOnly: true }])
        const reason = ({ message }) => journal.push(['refused', message])
        fresh.scenarioPreview(pick(names), options).then(note('images'), reason)
      },
      () => {
        const options = pick([{ catalogueOnly: true }, undefined])
        const target = next(9) ? image : null
        if (options || !globalThis.Module?._vcmiMobilePreviewMap)
          fresh.showScenarioPreview(target, pick(names), options)
      },
      () => {
        const detail = { key: pick(names) ?? '' }
        if (next(4)) detail.images = pick([[], ['data:live'], ['a', 'b']])
        const event = new CustomEvent('goonk-map-preview', { detail })
        listeners.get('goonk-map-preview')?.(event)
      },
      () => fresh.warmScenarioPreviews().then(note('warm')),
    ]
    for (let step = 0; step < 12; step++) {
      pick(steps)()
      if (next(3)) await settle()
      const { src, ...shown } = image
      journal.push([
        withoutFolder(src),
        shown.alt,
        shown.title,
        shown.loading,
        shown.decoding,
        { ...image.dataset },
        { ...copy.dataset },
      ])
    }
    await settle()
    await settle()
    return journal
  } finally {
    restore()
  }
}

export default function* scenarioPreviewCases() {
  for (let seed = 1; seed <= 1500; seed++)
    yield [`series ${seed}`, (_module, address) => play(address, seed)]
}
