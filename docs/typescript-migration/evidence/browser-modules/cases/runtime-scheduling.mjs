import { createRandom } from '../inputs.mjs'
import { createClock, settle } from '../virtual-clock.mjs'

const root = '/home/web_user/.local/share/vcmi'
const names = [
  'Goonk-auto',
  'goonk-auto',
  'goonk-auto',
  'Goonk-online-auto',
  'Manual',
  'other/goonk-auto',
]
const pathOf = (name) => `${root}/Saves/${name}.vsgm1`

function createModule(random, clock, journal) {
  const finish = (name, value) => {
    const failure = random.next(9) === 0
    const delay = random.pick([0, 0, 5, 200, 249, 250, 251, 400])
    return (done) => {
      journal.push([clock.now, name])
      const answer = () =>
        done(failure ? new Error(`${name} failed`) : null, value)
      if (delay) clock.plan(delay, answer)
      else answer()
    }
  }
  const mount = random.pick([
    { opts: { root } },
    { opts: { root } },
    { opts: { root } },
    { opts: { root, folder: 'sub' } },
    { opts: { root: '/elsewhere' } },
    {},
    undefined,
  ])
  const call =
    (name, value) =>
    (...args) => {
      const done = args.pop()
      journal.push([
        name,
        ...args.map((arg) => (arg === mount ? 'mount' : arg)),
      ])
      finish(name, value)(done)
    }
  const module = {
    FS: {
      lookupPath: (path) => {
        journal.push(['lookup', path])
        return { node: { mount } }
      },
      syncfs: call('sync'),
      readdir: () =>
        random.pick([
          ['Manual.vsgm1', 'GOONK-auto.vsgm1'],
          ['Goonk-online-auto.vsgm1'],
        ]),
      unlink: (path) => journal.push(['unlink', path]),
      readFile: () => new Uint8Array([2, 4, 6]),
    },
    HEAPU8: new Uint8Array(400),
    _malloc: (size) => {
      journal.push(['malloc', size])
      return size === 3 ? 300 : 10
    },
  }
  if (random.next(8))
    module.OPFS = {
      loadLocalEntry: call('load', { contents: 'entry' }),
      storeRemoteEntry: call('store'),
      removeRemoteEntry: call('remove'),
      callWorker: call('worker'),
    }
  if (module.OPFS && random.next(10) === 0)
    delete module.OPFS[
      random.pick(['loadLocalEntry', 'storeRemoteEntry', 'callWorker'])
    ]
  if (random.next(6) === 0) module.goonkTemporaryStorage = true
  if (random.next(2))
    module.fsUpdate = async (...args) => {
      journal.push([
        'cloud',
        ...args,
        String(module.HEAPU8.slice(10, 100)),
        String(module.HEAPU8.slice(300, 303)),
      ])
      if (random.next(4) === 0) throw new Error('cloud refused')
    }
  return module
}

function createToast(random, clock, journal) {
  if (random.next(7) === 0) return null
  const note =
    (name) =>
    (...values) =>
      journal.push([clock.now, name, ...values])
  const label = { replaceChildren: note('text') }
  return {
    classList: { add: note('add'), remove: note('remove') },
    querySelector: (name) =>
      name === '.save-toast__subtitle' && random.next(9) ? label : null,
    getAnimations: () =>
      Array.from({ length: random.next(3) }, () => ({
        finished: new Promise((resolve, reject) =>
          clock.plan(
            random.pick([1, 80, 80, 300]),
            random.next(5) ? resolve : () => reject(new Error('cancelled')),
          ),
        ),
      })),
  }
}

async function playSession(module, seed) {
  const random = createRandom(seed)
  const clock = createClock()
  const journal = []
  const engine = createModule(random, clock, journal)
  const toast = createToast(random, clock, journal)
  const page = new EventTarget()
  page.addEventListener('goonk-save-persisted', ({ detail }) =>
    journal.push([clock.now, detail]),
  )
  const key = random.pick([null, 'abcde', 'abcde', 'long key', new Error('no')])
  const restore = clock.install({
    window: page,
    document: {
      querySelector: (name) => (name === '#save-toast' ? toast : null),
    },
    localStorage: {
      getItem: (name) => {
        journal.push(['key', name])
        if (key instanceof Error) throw key
        return key
      },
    },
  })
  const nativeError = console.error
  console.error = (...event) => journal.push(event.map(String))
  try {
    module.installRuntimeScheduling(engine)
    const saves = []
    for (let step = 0; step < 6; step++) {
      saves.push(engine.persistLocalSave(pathOf(random.pick(names))))
      if (random.next(2))
        await clock.runUntil(
          clock.now + random.pick([1, 100, 249, 250, 251, 800]),
        )
    }
    await clock.runUntil(20000)
    journal.push(await Promise.all(saves), page.goonkRuntimeStats)
    for (let turn = random.next(3) ? 0 : 45; turn > 0; turn--) {
      const save = engine.persistLocalSave(pathOf('Manual'))
      await clock.runUntil(clock.now + 1000)
      await save
    }
    return [journal, page.goonkRuntimeStats]
  } finally {
    console.error = nativeError
    restore()
  }
}

async function playScheduler(module, seed) {
  const random = createRandom(seed)
  const clock = createClock()
  const journal = []
  const jobs = []
  const own = random.next(2)
  const save = module.createSaveScheduler({
    sync: (paths) => {
      journal.push([clock.now, paths])
      const failure = random.next(4) === 0
      return new Promise((resolve, reject) =>
        clock.plan(random.pick([1, 5, 9]), () =>
          failure ? reject(new Error('full')) : resolve(),
        ),
      )
    },
    onError: (error) => journal.push([clock.now, error.message]),
    ...(own ? { schedule: (job) => jobs.push(job) } : {}),
  })
  for (let step = 0; step < 12; step++) {
    const name = random.pick(names)
    save(name).then(
      (value) => journal.push([clock.now, step, name, value]),
      (error) => journal.push([clock.now, step, name, error.message]),
    )
    if (random.next(3) === 0) await clock.runUntil(clock.now + random.next(8))
    if (random.next(3) === 0) void jobs.shift()?.()
  }
  while (jobs.length) {
    void jobs.shift()()
    await clock.runUntil(clock.now + 20)
  }
  await clock.runUntil(1000)
  return journal
}

async function playStorage(module, seed, action) {
  const random = createRandom(seed)
  const clock = createClock()
  const journal = []
  const engine = createModule(random, clock, journal)
  const paths = Array.from({ length: 1 + random.next(3) }, () =>
    pathOf(random.pick(names)),
  )
  const result = module[action](engine, paths).then(
    (value) => ['done', value],
    (error) => [error.name, error.message],
  )
  await clock.runUntil(5000)
  await settle()
  const [kind, text] = await result
  journal.push(kind, kind === 'TypeError' ? '' : text)
  return journal
}

export default function* runtimeSchedulingCases() {
  for (let seed = 1; seed <= 3000; seed++) {
    yield [`session ${seed}`, (module) => playSession(module, seed)]
    yield [`scheduler ${seed}`, (module) => playScheduler(module, seed)]
    for (const action of ['persistSaveFiles', 'deleteSoloAutosave'])
      yield [`${action} ${seed}`, (module) => playStorage(module, seed, action)]
  }
}
