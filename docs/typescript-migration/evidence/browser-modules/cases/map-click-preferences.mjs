import { oddValues } from '../inputs.mjs'

const stores = (value, log) => ({
  missing: undefined,
  none: null,
  working: {
    getItem: (key) => (log.push(['read', key]), value),
    setItem: (key, text) => log.push(['write', key, text]),
  },
  refusing: {
    getItem() {
      throw new Error('read')
    },
    setItem() {
      throw new Error('write')
    },
  },
})

function exercise(module, value, name, shared) {
  const log = []
  const { localStorage, dispatchEvent } = globalThis
  Object.defineProperty(globalThis, 'localStorage', {
    value: stores('true', log)[shared],
    configurable: true,
    writable: true,
  })
  globalThis.dispatchEvent = (event) => log.push(['event', event.type])
  try {
    const store = stores(value, log)[name]
    return [
      module.mapTwoClicks(store),
      module.setMapTwoClicks(value, store),
      module.mapTwoClicks(store),
      module.mapTwoClicks(stores(value, log).refusing),
      log,
    ]
  } finally {
    Object.defineProperty(globalThis, 'localStorage', {
      value: localStorage,
      configurable: true,
      writable: true,
    })
    globalThis.dispatchEvent = dispatchEvent
  }
}

export default function* mapClickPreferenceCases() {
  const names = Object.keys(stores('', []))
  for (const value of [...oddValues, 'true', 'false'])
    for (const name of names)
      for (const shared of names)
        yield [
          `${String(value)} ${name} ${shared}`,
          (module) => exercise(module, value, name, shared),
        ]
  yield [
    'without an event target',
    (module) => module.setMapTwoClicks(true, stores('', []).working),
  ]
}
