import { createRandom, oddValues } from '../inputs.mjs'

const names = [
  'defaultBattleView',
  'setDefaultBattleView',
  'battleOneClick',
  'setBattleOneClick',
  'spellOneClick',
  'setSpellOneClick',
  'battleLossEstimates',
  'setBattleLossEstimates',
]
const values = [...oddValues, 'vertical', 'classic', true, false]

function createStorage(kind, log) {
  const content = new Map()
  const act = (name, action) => {
    log.push(name)
    if (kind === 'denied') throw new RangeError('denied')
    return action()
  }
  return {
    getItem: (key) => act(`get ${key}`, () => content.get(key) ?? null),
    setItem: (key, value) =>
      act(`set ${key} ${typeof value} ${value}`, () => {
        if (kind === 'full') throw new RangeError('full')
        content.set(key, value)
      }),
  }
}

function playPreferences(module, steps, kinds) {
  const log = []
  const storages = {
    given: createStorage(kinds.given, log),
    missing: undefined,
    none: null,
  }
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  const { dispatchEvent } = globalThis
  const local =
    kinds.local === 'absent' ? undefined : createStorage(kinds.local, log)
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    get() {
      if (kinds.local === 'blocked') throw new RangeError('blocked')
      return local
    },
  })
  globalThis.dispatchEvent = kinds.silent
    ? undefined
    : (event) => log.push([event.constructor.name, event.type])
  try {
    for (const [name, value, storage] of steps)
      log.push([
        name,
        name.startsWith('set')
          ? module[name](value, storages[storage])
          : module[name](storages[storage]),
      ])
    return log
  } finally {
    globalThis.dispatchEvent = dispatchEvent
    if (descriptor)
      Object.defineProperty(globalThis, 'localStorage', descriptor)
    else delete globalThis.localStorage
  }
}

export default function* battlePreferencesCases() {
  const random = createRandom(54)
  yield [
    'untouched fallbacks',
    (module) =>
      playPreferences(
        module,
        names.filter((name) => !name.startsWith('set')).map((name) => [name]),
        { given: 'normal', local: 'blocked' },
      ),
  ]
  for (let index = 0; index < 10000; index++) {
    const steps = Array.from({ length: 12 }, () => [
      random.pick(names),
      random.pick(values),
      random.pick(['given', 'given', 'missing', 'none']),
    ])
    const kinds = {
      given: random.pick(['normal', 'normal', 'full', 'denied']),
      local: random.pick(['normal', 'normal', 'denied', 'blocked', 'absent']),
      silent: random.next(6) === 0,
    }
    yield [
      `preferences ${index}`,
      (module) => playPreferences(module, steps, kinds),
    ]
  }
}
