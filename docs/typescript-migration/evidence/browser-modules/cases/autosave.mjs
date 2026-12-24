import { createRandom, sample } from '../inputs.mjs'

const fields = {
  mode: ['map', 'map', 'map', 'lobby', 'battle', 'town'],
  autosaveAllowed: [true, true, true, false],
  heroMoving: [false, false, true],
  onlineGame: [false, true, null],
}
const paths = [
  '/saves/goonk-auto.vsgm1',
  '/saves/GOONK-AUTO.VSGM1',
  '/saves/goonk-online-auto.vsgm1',
  '/saves/goonk-auto.vcgm1',
  'goonk-auto.vsgm1',
  '/other.vsgm1',
]
const actions = [
  'update',
  'update',
  'tick',
  'tick',
  'accepted',
  'persisted',
  'persisted',
]

const drawStep = (random) => ({
  name: random.pick(actions),
  state: sample(fields, random),
  shift: random.pick([0, 0, 0, 1, -1]),
  accepted: random.next(3) > 0,
  result: {
    path: random.pick(paths),
    ok: random.next(3) > 0,
    ...random.pick([{}, { error: 'disk' }, { error: '' }]),
  },
  elapsed: random.pick([0, 1, 10000, 59999, 60000, 60001]),
})

async function playSaves(module, steps, bare) {
  let now = 1000
  let requested = 0
  const events = []
  const { now: realNow } = Date
  Date.now = () => now
  try {
    const controller = module.createAutosave({
      request(id) {
        requested = id
        events.push(['request', id])
      },
      ...(bare
        ? {}
        : { onStatus: (status) => events.push(status), clock: () => now }),
    })
    const play = {
      update: ({ state }) => controller.update(state),
      tick: () => controller.tick(),
      accepted: ({ shift, accepted }) =>
        controller.accepted({ id: requested + shift, accepted }),
      persisted: ({ result }) => controller.persisted(result),
    }
    for (const step of steps) {
      now += step.elapsed
      events.push([step.name, play[step.name](step)])
      await null
    }
    return [events, Object.keys(controller)]
  } finally {
    Date.now = realNow
  }
}

function createPage(log, module) {
  const listeners = []
  const listenTo = (owner) => (type, listener) => {
    log.push([owner, type])
    listeners.push([type, listener])
  }
  return {
    listeners,
    window: {
      Module: module,
      addEventListener: listenTo('window'),
      dispatchEvent: (event) =>
        log.push([event.constructor.name, event.type, event.detail]),
    },
    document: { hidden: false, addEventListener: listenTo('document') },
  }
}

async function playPage(module, steps, engine) {
  const log = []
  const command = (...values) => log.push(['command', ...values])
  const engines = {
    ready: { _vcmiMobileCommand: command },
    loading: {},
    absent: undefined,
  }
  const page = createPage(log, engines[engine])
  const { setInterval: realInterval } = globalThis
  const { now: realNow } = Date
  let now = 1000
  Date.now = () => now
  let repeat
  globalThis.window = page.window
  globalThis.document = page.document
  globalThis.setInterval = (listener, delay) => {
    log.push(['interval', delay])
    repeat = listener
  }
  const fire = (type, detail) => {
    for (const [known, listener] of page.listeners)
      if (known === type) listener(new CustomEvent(type, { detail }))
  }
  const play = {
    update: ({ state }) => fire('goonk-state', state),
    tick: ({ shift }) => (shift ? repeat() : fire('goonk-save-now', undefined)),
    accepted: ({ accepted, shift }) =>
      fire('goonk-autosave-accepted', { id: 1 + shift, accepted }),
    persisted: ({ result, shift }) => {
      if (shift) {
        page.document.hidden = shift > 0
        fire('visibilitychange', undefined)
      } else fire('goonk-save-persisted', result)
    },
  }
  try {
    const controller = module.installAutosave()
    for (const step of steps) {
      now += step.elapsed
      play[step.name](step)
      await null
      log.push({ ...page.window.goonkAutosaveStatus })
    }
    return [log, Object.keys(controller)]
  } finally {
    globalThis.setInterval = realInterval
    Date.now = realNow
    delete globalThis.window
    delete globalThis.document
  }
}

export default function* autosaveCases() {
  const random = createRandom(56)
  for (let index = 0; index < 15000; index++) {
    const steps = Array.from({ length: 14 }, () => drawStep(random))
    const bare = random.next(8) === 0
    yield [`saves ${index}`, (module) => playSaves(module, steps, bare)]
  }
  for (let index = 0; index < 5000; index++) {
    const steps = Array.from({ length: 14 }, () => drawStep(random))
    const engine = random.pick(['ready', 'ready', 'loading', 'absent'])
    yield [`page ${index}`, (module) => playPage(module, steps, engine)]
  }
}
