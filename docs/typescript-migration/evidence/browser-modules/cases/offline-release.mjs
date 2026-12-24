import { combinations, createRandom } from '../inputs.mjs'
import { createClock } from '../virtual-clock.mjs'

const moments = [
  0, 1, 700, 1499, 1501, 7999, 8001, 11999, 12001, 119999, 130000,
]
const events = ['addEventListener', 'removeEventListener']

function createTarget(name, journal, clock) {
  const target = new EventTarget()
  for (const method of events) {
    const native = target[method].bind(target)
    target[method] = (event, listener, options) => {
      journal.push([clock.now, name, method, event, Object.keys(options ?? {})])
      native(event, listener, options)
    }
  }
  return target
}

const announce = (target, event) => target.dispatchEvent(new Event(event))

function createWorker(name, state, { journal, clock }) {
  const worker = createTarget(name, journal, clock)
  return Object.assign(worker, {
    state,
    postMessage: () => {},
    become(next) {
      worker.state = next
      announce(worker, 'statechange')
    },
  })
}

function answerRequest(world, worker) {
  const { next, pick, journal, clock } = world
  const kind = next(6)
  worker.postMessage = (message, ports) => {
    journal.push([clock.now, 'request', message, ports.length])
    if (kind === 1) worker.state = 'redundant'
    if (kind === 2) world.switchController()
    if (kind < 3) throw new Error('Worker is gone')
    const answer = pick([true, true, true, false, 'yes'])
    if (kind > 3) clock.plan(pick(moments), () => ports[0].postMessage(answer))
  }
}

function createRegistration(world) {
  const { next, pick, journal, clock } = world
  const registration = createTarget('registration', journal, clock)
  const states = ['installed', 'installing', 'redundant']
  const create = (name) => createWorker(name, pick(states), world)
  Object.assign(registration, {
    waiting: next(3) ? null : create('waiting'),
    installing: next(2) ? null : create('installing'),
  })
  if (registration.waiting) answerRequest(world, registration.waiting)
  const appear = () => {
    const worker = createWorker('late', 'installed', world)
    answerRequest(world, worker)
    registration.waiting = worker
    const { installing } = registration
    registration.installing = null
    installing?.become(pick(['installed', 'redundant', 'activating']))
  }
  const begin = () => {
    registration.installing = createWorker('begun', 'installing', world)
    announce(registration, 'updatefound')
  }
  const plans = next(4)
  if (plans > 1) clock.plan(pick(moments), begin)
  if (plans) clock.plan(pick(moments), appear)
  registration.update = () => {
    journal.push([clock.now, 'update'])
    if (!next(4)) appear()
    return new Promise((resolve, reject) => {
      const outcome = next(4)
      if (outcome === 1) clock.plan(pick(moments), reject)
      else if (outcome) clock.plan(pick(moments), resolve)
    })
  }
  return registration
}

function createWorld(seed) {
  const random = createRandom(seed)
  const { next, pick } = random
  const clock = createClock()
  const journal = []
  const world = { ...random, clock, journal }
  const serviceWorker = createTarget('container', journal, clock)
  serviceWorker.controller = next(12) ? { id: 'old' } : null
  world.switchController = () => {
    serviceWorker.controller = pick([{ id: 'new' }, { id: 'new' }, null])
    announce(serviceWorker, 'controllerchange')
  }
  const registration = createRegistration(world)
  const failure = pick([new Error('blocked'), new TypeError('Bad script')])
  const answer = () =>
    next(15) ? Promise.resolve(registration) : Promise.reject(failure)
  Object.assign(serviceWorker, {
    register: (url, options) => {
      journal.push([url.pathname.split('/').at(-1), options])
      return answer()
    },
    getRegistration: () => (next(10) ? answer() : Promise.resolve(undefined)),
  })
  if (next(3)) clock.plan(pick(moments), world.switchController)
  if (!next(4))
    clock.plan(pick(moments), () => announce(serviceWorker, 'controllerchange'))
  world.window = createTarget('window', journal, clock)
  world.document = createTarget('document', journal, clock)
  world.document.visibilityState = 'visible'
  world.navigator = {
    onLine: !!next(15),
    serviceWorker: next(20) ? serviceWorker : undefined,
  }
  return world
}

class PlainChannel {
  static closed = 0
  constructor() {
    this.port1 = {
      onmessage: null,
      close: () => {
        PlainChannel.closed++
        this.closed = true
      },
    }
    this.port2 = {
      postMessage: (data) =>
        queueMicrotask(() => {
          if (!this.closed) this.port1.onmessage?.({ data })
        }),
    }
  }
}

function installWorld(world) {
  const { clock, journal, navigator, window, document } = world
  const { warn } = console
  console.warn = (...message) => {
    journal.push([clock.now, ...message])
  }
  const restore = clock.install({
    navigator,
    window,
    document,
    crossOriginIsolated: !!world.next(20),
    MessageChannel: PlainChannel,
    location: { reload: () => journal.push([clock.now, 'reload']) },
  })
  return () => {
    restore()
    console.warn = warn
  }
}

async function refresh(module, seed) {
  const world = createWorld(seed * 7919)
  const { clock, journal } = world
  const restore = installWorld(world)
  try {
    const note = (...result) => journal.push([clock.now, ...result])
    module
      .refreshOfflineRelease((message) => note('status', message))
      .then(
        (result) => note('result', result),
        (error) => note('error', error?.message),
      )
    PlainChannel.closed = 0
    await clock.runUntil(400000)
    return [journal, PlainChannel.closed]
  } finally {
    restore()
  }
}

async function watch(module, seed) {
  const world = createWorld(seed * 7919)
  const { next, pick, clock, journal, navigator, document, window } = world
  const restore = installWorld(world)
  const ready = (worker) => journal.push([clock.now, 'ready', worker.state])
  try {
    const stop = await module.watchOfflineRelease(next(6) ? ready : undefined)
    for (let step = 0; step < 12; step++) {
      navigator.onLine = !!next(4)
      document.visibilityState = pick(['visible', 'visible', 'hidden'])
      const pause = pick([1, 9000, 29999, 30000, 30001])
      await clock.runUntil(clock.now + pause)
      if (next(3)) announce(document, 'visibilitychange')
      else announce(window, 'online')
    }
    journal.push([clock.now, 'stop', stop()])
    announce(window, 'online')
    await clock.runUntil(clock.now + 200000)
    return journal
  } finally {
    restore()
  }
}

async function follow(module, [waiting, installing, later]) {
  const world = createWorld(1)
  const { clock, journal, navigator } = world
  const create = (state) => state && createWorker(state, state, world)
  const registration = createTarget('registration', journal, clock)
  Object.assign(registration, {
    waiting: create(waiting),
    installing: create(installing),
    update: async () => journal.push([clock.now, 'update']),
  })
  navigator.serviceWorker = { getRegistration: async () => registration }
  const restore = installWorld(world)
  Object.assign(globalThis, { crossOriginIsolated: true })
  try {
    const stop = await module.watchOfflineRelease((worker) =>
      journal.push([clock.now, 'ready', worker.state]),
    )
    for (const state of later) {
      registration.installing?.become(state)
      announce(registration, 'updatefound')
    }
    stop()
    return journal
  } finally {
    restore()
  }
}

export default function* offlineReleaseCases() {
  const states = [null, 'installing', 'installed', 'redundant']
  const series = [
    ['installed', 'installed'],
    ['activating', 'installed', 'redundant'],
    ['redundant', 'installed'],
    [],
  ]
  for (const plan of combinations({ 0: states, 1: states, 2: series }))
    yield [
      `follow ${JSON.stringify(plan)}`,
      (module) => follow(module, Object.values(plan)),
    ]
  for (let seed = 1; seed <= 6000; seed++) {
    yield [`refresh ${seed}`, (module) => refresh(module, seed)]
    if (seed <= 2000) yield [`watch ${seed}`, (module) => watch(module, seed)]
  }
}
