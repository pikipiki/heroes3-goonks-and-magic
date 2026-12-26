import {
  combinations,
  createRandom,
  inEachLanguage,
  oddValues,
} from '../inputs.mjs'

const root = '/home/web_user/.local/share/vcmi'
const paths = [
  'Data/a.lod',
  'data/a.lod',
  'Maps/b.h3m',
  'Mp3/c.ogg',
  'Mods/d/e.json',
  'Mods/../e',
  'Mods/./e',
  'Mods//e',
  'Mods/',
  'Data',
  'Saves/one.vsgm1',
  'saves/two.vsgm1',
  'Savesx',
  'config/settings.json',
  '',
  '/',
].flatMap((path) => [path, `${root}/${path}`, `/x${root}/${path}`])
const quantities = [...oddValues, 1023, 1048575, 1048576, 1572864, 7e9]

const storageOf = (values, journal = [], failing = false) => {
  const access =
    (name) =>
    (...request) => {
      journal.push([name, ...request])
      if (failing) throw new Error('blocked')
      return values[request[0]] ?? null
    }
  return {
    getItem: access('get'),
    setItem: access('set'),
    removeItem: access('remove'),
  }
}

async function withGlobals(values, action) {
  const saved = Object.entries(values).map(([name]) => [
    name,
    Object.getOwnPropertyDescriptor(globalThis, name),
  ])
  for (const [name, value] of Object.entries(values))
    Object.defineProperty(globalThis, name, { configurable: true, value })
  try {
    return await action()
  } finally {
    for (const [name, descriptor] of saved)
      if (descriptor) Object.defineProperty(globalThis, name, descriptor)
      else delete globalThis[name]
  }
}

function* deviceCases() {
  const agents = [undefined, '', 'Android', 'iphone', 'iPad', 'iPod', 'Mac']
  const devices = [
    null,
    {},
    ...combinations({
      userAgent: agents,
      userAgentData: [undefined, null, { mobile: true }, { mobile: 1 }],
    }),
  ]
  for (const device of [undefined, ...devices])
    for (const own of [undefined, { userAgent: 'Android' }])
      yield [
        `device ${JSON.stringify([device, own])}`,
        (module) =>
          withGlobals({ navigator: own }, () => [
            module.isMobileDevice(device),
            module.defaultReserveBytes(device),
            module.hasStorageQuota({ quota: 2e8, usage: 0 }, 1),
          ]),
      ]
}

function* failureCases() {
  const key = 'heroes-goonk.storage-failed'
  const kinds = [undefined, null, {}, 'true', 'false', 'blocked']
  const create = (kind, journal) =>
    typeof kind === 'string'
      ? storageOf({ [key]: kind }, journal, kind === 'blocked')
      : kind
  for (const kind of kinds)
    for (const other of kinds)
      for (const name of [
        'isStorageFailed',
        'markStorageFailed',
        'clearStorageFailed',
      ])
        yield [
          `${name} ${JSON.stringify([kind, other])}`,
          (module) => {
            const journal = []
            const storages = [create(kind, journal), create(other, journal)]
            const globals = {
              localStorage: create('true', journal),
              sessionStorage: create('false', journal),
            }
            return withGlobals(globals, () => [
              module[name](...storages),
              module[name](),
              journal,
            ])
          },
        ]
}

const reasons = [
  'unknown transient reason',
  'QuotaExceededError',
  'no space left',
  'Storage',
  'disk',
  'full',
  'NotReadableError',
  'NoModificationAllowedError',
  'no modification',
  'FILE_ERROR_NO_SPACE',
  'offline',
  '',
]

function* quotaCases() {
  for (const error of [
    ...oddValues,
    'disk',
    ...combinations({
      name: [undefined, null, 0, ...reasons],
      message: [undefined, null, ...reasons],
    }),
  ])
    yield [
      `error ${JSON.stringify(error)}`,
      (module) => module.isStorageUnavailable(error),
    ]
  const estimates = [
    undefined,
    null,
    {},
    ...combinations({
      quota: [undefined, '900', NaN, Infinity, 0, 500, 2e8],
      usage: [undefined, null, 'x', -5, 100, 499],
    }),
  ]
  for (const estimate of estimates)
    for (const needed of [undefined, null, NaN, -1, 0, 1, 400, 1e8])
      for (const reserve of [[], [0], [100]])
        yield [
          `quota ${JSON.stringify([estimate, needed, reserve])}`,
          (module) => module.hasStorageQuota(estimate, needed, ...reserve),
        ]
}

function* manifestCases() {
  const known = { hash: 'one', size: 5 }
  const indexes = [
    undefined,
    '',
    'null',
    '5',
    '"text"',
    '[]',
    'broken{',
    '{}',
    ...[
      known,
      { ...known, size: 6 },
      { hash: 'two', size: 5 },
      null,
      'one',
      {},
    ].map((entry) => JSON.stringify({ a: entry, b: known })),
  ]
  const files = [
    { path: 'a', ...known },
    { path: 'b', hash: 'one', size: 5 },
    { path: 'c', hash: 'three' },
    { path: 'd' },
  ]
  const manifests = [
    undefined,
    null,
    {},
    { files: null },
    ...files.map((_, count) => ({ files: files.slice(0, count) })),
    { files },
  ]
  for (const manifest of manifests)
    for (const index of indexes)
      for (const failing of [true, false])
        yield [
          `manifest ${JSON.stringify([manifest, index, failing])}`,
          (module) => {
            const values = { 'heroes-goonk.asset-index.v1': index }
            const storage = storageOf(values, [], failing)
            try {
              return [
                module.missingManifestBytes(manifest, storage),
                module.missingManifestBytes(manifest, null),
                module.missingManifestBytes(manifest, {}),
              ]
            } catch (error) {
              return error.name
            }
          },
        ]
}

async function removal(module, seed) {
  const { next, pick } = createRandom(seed)
  const journal = []
  const entries = Object.fromEntries(
    Array.from({ length: next(9) }, () => [
      pick(paths),
      { isDir: !next(5), length: pick([5, 0, undefined, -3, '7', NaN]) },
    ]),
  )
  const opfs = {
    list: async (folder) => {
      journal.push(['list', folder])
      return entries
    },
    unlink: async (...request) => {
      journal.push(['unlink', ...request])
      if (!next(8)) throw new Error('locked')
    },
    flush: async (folder) => journal.push(['flush', folder]),
  }
  const options = { opfs, storage: storageOf({}, journal) }
  if (next(4)) options.onProgress = (progress) => journal.push(progress)
  try {
    journal.push(module.storageSummary(entries))
    return [await module.removeGameData(options), journal]
  } catch (error) {
    return [error.message, journal]
  }
}

const outsideWeb = (address) => !address.includes('/web/')

const watchedName = (journal) => ({
  startsWith: (prefix) => {
    journal.push(['prefix', prefix.endsWith('/:') && outsideWeb(prefix)])
    return false
  },
})

function* shellCases() {
  const scope = new URL('https://host.test/game/')
  const names = [
    'heroes-goonk-shell:/game/:1',
    'heroes-goonk-shell:/other/:1',
    'heroes-goonk-shell:/game/',
    'other',
  ]
  const registrations = [undefined, scope.href, 'https://host.test/']
  for (const registered of registrations)
    for (const worker of [true, false])
      for (const cached of [true, false])
        for (const given of [true, false])
          yield [
            `shell ${registered} ${worker} ${cached} ${given}`,
            (module) => {
              const journal = []
              const serviceWorker = {
                getRegistration: async (address) => {
                  journal.push(given ? address : outsideWeb(address))
                  return (
                    registered && {
                      scope: registered,
                      unregister: async () => journal.push('unregister'),
                    }
                  )
                },
              }
              const caches = {
                keys: async () => (given ? names : [watchedName(journal)]),
                delete: async (name) => journal.push(['delete', name]),
              }
              const options = {
                cacheStorage: cached ? caches : undefined,
                serviceWorker: worker ? serviceWorker : undefined,
                scope,
              }
              const globals = {
                caches: cached ? caches : undefined,
                navigator: {
                  serviceWorker: worker ? serviceWorker : undefined,
                },
              }
              return withGlobals(globals, async () => [
                await module.offlineShellCaches(given ? options : undefined),
                await module.removeOfflineShell(given ? options : undefined),
                journal,
              ])
            },
          ]
}

async function lockSeries(module, seed) {
  const { next, pick } = createRandom(seed)
  const journal = []
  const listeners = {}
  let index = 'first'
  const locks = {
    request: (name, options, hold) => {
      journal.push([name, options])
      if (!next(6)) return Promise.reject(new Error('refused'))
      return hold({}).then((value) => journal.push(['released', value]))
    },
  }
  const target = {
    location: { reload: () => journal.push('reload') },
    addEventListener: (name, listener) => (listeners[name] = listener),
  }
  const getItem = () => {
    if (index === 'blocked') throw new Error('blocked')
    return index
  }
  if (next(6)) target.localStorage = { getItem }
  const given = next(2)
  const globals = { navigator: { locks }, window: target }
  return withGlobals(globals, async () => {
    const options = given ? { locks, target } : undefined
    journal.push(await module.holdGameStorage(options))
    for (let step = 0; step < 10; step++) {
      const action = next(4)
      if (!action) index = pick(['first', 'second', null, 'blocked'])
      else if (action === 1) listeners.pagehide({ persisted: true })
      else listeners.pageshow({ persisted: !!next(4) })
      await new Promise((resolve) => setImmediate(resolve))
      journal.push(step)
    }
    return journal
  })
}

function lateLock(module, hiddenFirst) {
  const journal = []
  const listeners = {}
  const grants = []
  let index = 'first'
  const locks = {
    request: (name, options, hold) =>
      new Promise((resolve) => {
        grants.push(() => resolve(hold({})))
      }),
  }
  const target = {
    localStorage: { getItem: () => index },
    location: { reload: () => journal.push('reload') },
    addEventListener: (name, listener) => (listeners[name] = listener),
  }
  module.holdGameStorage({ locks, target }).then((held) => journal.push(held))
  if (hiddenFirst) listeners.pagehide?.({ persisted: true })
  index = 'second'
  grants.forEach((grant) => grant())
  return new Promise((resolve) => {
    setImmediate(() => resolve([journal, Object.keys(listeners)]))
  })
}

function* maintenanceCases() {
  for (const hiddenFirst of [true, false])
    yield [
      `late lock ${hiddenFirst}`,
      (module) => lateLock(module, hiddenFirst),
    ]

  const actions = [() => 'done', async () => 'later', () => undefined]
  for (const lock of [null, {}, 'none'])
    for (const [index, action] of actions.entries())
      yield [
        `maintenance ${JSON.stringify(lock)} ${index}`,
        async (module) => {
          const journal = []
          const request = async (name, options, hold) => {
            journal.push([name, options])
            return hold(lock)
          }
          const locks = lock === 'none' ? lock && null : { request }
          return [await module.withStorageMaintenance(locks, action), journal]
        },
      ]
}

export default function* gameStorageCases() {
  yield* deviceCases()
  yield* failureCases()
  yield* quotaCases()
  yield* manifestCases()
  yield* shellCases()
  yield* maintenanceCases()
  yield [
    'no locks',
    (module) =>
      withGlobals({ navigator: {}, window: {} }, () =>
        module.holdGameStorage(),
      ),
  ]
  for (const path of paths)
    yield [`path ${path}`, (module) => module.isGameData(path)]
  for (const quantity of quantities)
    yield [
      `format ${String(quantity)}`,
      inEachLanguage((module) =>
        [[], ['fr'], ['en'], ['de']].flatMap((language) => [
          module.formatStorage(quantity, ...language),
          module.formatStorageFiles(quantity, ...language),
        ]),
      ),
    ]
  for (const host of ['a.test', `<b>&amp;"'`, ...oddValues])
    yield [
      `guide ${String(host)}`,
      (module) => [module.storageGuide(host), module.storageHelp()],
    ]
  for (let seed = 1; seed <= 3000; seed++) {
    yield [`removal ${seed}`, (module) => removal(module, seed)]
    if (seed <= 800)
      yield [`locks ${seed}`, (module) => lockSeries(module, seed)]
  }
}
