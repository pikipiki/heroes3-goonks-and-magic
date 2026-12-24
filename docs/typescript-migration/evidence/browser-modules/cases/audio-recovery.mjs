import { combinations, createRandom, oddValues } from '../inputs.mjs'

const navigators = [
  undefined,
  null,
  {},
  { audioSession: null },
  { audioSession: { type: 'ambient' } },
  { audioSession: { type: 'playback' } },
  { audioSession: Object.freeze({ type: 'ambient' }) },
  { audioSession: Object.freeze({ type: 'playback' }) },
]

const copyNavigator = (nav) =>
  Object.isFrozen(nav?.audioSession) ? nav : structuredClone(nav)

function createNode(journal, { failing, callback, channels, name }) {
  const node = {
    name,
    bufferSize: 2048,
    channelCount: channels,
    onaudioprocess: callback,
    connect: (destination) => {
      journal.push([name, 'connect', destination])
      if (failing.includes(`${name} connect`)) throw new Error('no route')
    },
    disconnect: () => {
      journal.push([name, 'disconnect'])
      if (failing.includes(`${name} disconnect`)) throw new Error('detached')
    },
  }
  return node
}

const describeNode = (node) =>
  node && [node.name, typeof node.onaudioprocess, node.onaudioprocess]

function repair(module, setup, options) {
  const journal = []
  const node = createNode(journal, { ...setup, name: 'old' })
  const audioContext = { state: setup.state, destination: 'speaker' }
  if (setup.creates)
    audioContext.createScriptProcessor = function (...request) {
      journal.push([this === audioContext, ...request])
      if (setup.creates === 'throws') throw new Error('unsupported')
      return createNode(journal, { ...setup, callback: null, name: 'new' })
    }
  const audio = {
    scriptProcessorNode: setup.playing ? node : undefined,
    currentOutputBuffer: setup.buffer,
  }
  const mixer = { audio }
  if (setup.state !== 'absent') mixer.audioContext = audioContext
  const result = module.repairSDLAudio({ SDL2: mixer }, options)
  return [
    result,
    journal,
    describeNode(node),
    describeNode(audio.scriptProcessorNode),
  ]
}

const errors = [
  new Error('Gesture needed'),
  new Error(''),
  'refused',
  { message: 'object' },
  { message: 0 },
  ...oddValues,
]

function createSession(seed) {
  const { next, pick } = createRandom(seed)
  const journal = []
  const settles = []
  const createContext = (name) => {
    const context = {
      name,
      state: pick(['suspended', 'running', 'closed', 'interrupted']),
      resume: () => {
        journal.push([name, 'resume'])
        if (!next(9)) throw pick(errors)
        return new Promise((resolve, reject) => {
          settles.push(() => {
            if (!next(3)) return reject(pick(errors))
            if (next(3)) context.state = 'running'
            return resolve()
          })
        })
      },
    }
    const watch = (kind) => (event, listener) =>
      journal.push([name, kind, event, typeof listener])
    if (next(4)) context.addEventListener = watch('watch')
    if (next(4)) context.removeEventListener = watch('forget')
    return context
  }
  const contexts = [null, undefined, createContext('one'), createContext('two')]
  const session = { context: pick(contexts), muted: !next(4) }
  const change = [
    () => (session.context = pick(contexts)),
    () => (session.muted = !session.muted),
    () => {
      const context = session.context
      if (context) context.state = pick(['suspended', 'running', 'closed'])
    },
    () => settles.splice(next(settles.length), 1)[0]?.(),
  ]
  return { next, pick, journal, settles, session, change }
}

async function recoverySeries(module, seed) {
  const { next, pick, journal, settles, session, change } = createSession(seed)
  const options = {
    getContext: () => session.context,
    isMuted: () => session.muted,
  }
  if (next(5)) options.onChange = (status) => journal.push(status)
  if (next(3))
    options.prepareOutput = (request) => {
      journal.push(request)
      if (!next(3)) throw new Error('route')
    }
  const recovery = module.createAudioRecovery(options)
  const waiting = []
  for (let step = 0; step < 16; step++) {
    const action = next(3)
    if (!action) journal.push(recovery.observe())
    else if (action === 1)
      waiting.push(recovery.resume(...pick([[], [{ repair: true }], [{}]])))
    else pick(change)()
    if (next(2)) await new Promise((resolve) => setImmediate(resolve))
  }
  while (settles.length) settles.shift()()
  return [journal, await Promise.all(waiting), Object.keys(recovery)]
}

async function installSeries(module, seed) {
  const { next, pick, journal, settles, session, change } = createSession(seed)
  const listeners = []
  const target = (name) => ({
    addEventListener: (event, listener, options) => {
      journal.push([name, event, options])
      listeners.push(listener)
    },
  })
  const doc = { ...target('page'), visibilityState: 'visible' }
  const win = {
    ...target('window'),
    navigator: copyNavigator(pick(navigators)),
  }
  const engine = () => ({ SDL2: { audioContext: session.context } })
  win.Module = pick([undefined, engine()])
  const options = {
    isMuted: () => session.muted,
    onChange: (status) => journal.push(status),
  }
  if (next(3)) Object.assign(options, { getModule: engine, doc, win })
  Object.assign(globalThis, { window: win, document: doc })
  try {
    const audio = module.installAudioRecovery(options)
    for (let step = 0; step < 12; step++) {
      doc.visibilityState = pick(['visible', 'hidden'])
      if (next(3)) pick(listeners)()
      else pick(change)()
      if (next(2)) await new Promise((resolve) => setImmediate(resolve))
    }
    while (settles.length) settles.shift()()
    await new Promise((resolve) => setImmediate(resolve))
    return [journal, audio.observe(), win.navigator?.audioSession]
  } finally {
    delete globalThis.window
    delete globalThis.document
  }
}

export default function* audioRecoveryCases() {
  for (const [index, nav] of navigators.entries())
    yield [
      `session ${index}`,
      (module) => {
        const copy = copyNavigator(nav)
        return [module.configurePlaybackSession(copy), copy]
      },
    ]
  for (const engine of [undefined, null, {}, { SDL2: {} }])
    yield [
      `no mixer ${JSON.stringify(engine)}`,
      (module) => module.repairSDLAudio(engine, { rebuild: true }),
    ]
  const setups = combinations({
    state: ['running', 'suspended', 'closed', 'absent'],
    playing: [true, false],
    creates: [true, false, 'throws'],
    callback: ['mix', null, () => 'mix'],
    channels: [0, 1],
    buffer: [undefined, {}, { numberOfChannels: 6 }],
    failing: [[], ['old connect'], ['new connect'], ['old disconnect']],
  })
  let turn = 0
  for (const setup of setups)
    for (const options of [undefined, {}, { rebuild: true }])
      yield [`repair ${turn++}`, (module) => repair(module, setup, options)]
  for (let seed = 1; seed <= 1500; seed++) {
    yield [`recovery ${seed}`, (module) => recoverySeries(module, seed)]
    yield [`install ${seed}`, (module) => installSeries(module, seed)]
  }
}
