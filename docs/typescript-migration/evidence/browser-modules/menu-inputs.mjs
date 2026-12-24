const modes = ['menu', 'menu', 'lobby', 'connecting', 'map', 'map', 'map']
export const files = {
  '/home/web_user/.local/share/vcmi/Saves/one.vsgm1': { length: 5000 },
  '/home/web_user/.local/share/vcmi/Data/pack.lod': { length: 90000000 },
  '/home/web_user/.local/share/vcmi/Saves': { isDir: true },
}
const hosted = {
  endpoint: 'https://relay.example/hosted/turn',
  poolEndpoint: 'https://pool.example/hosted/turn',
  publicKey: 'AQID-_8',
}
export const hostedSettings = [undefined, {}, hosted, hosted]
const speeds = [0, 25, 50, 100, 150, 200]
const errors = [undefined, '', 'Disk full']

export const createState = ({ next, pick }) => ({
  mode: pick([...modes, 'battle', 'dialog', 'town']),
  day: pick([undefined, 0, 3, 3, 3, 3]),
  autosaveAllowed: pick([undefined, false, true, true, true]),
  heroMoving: pick([undefined, false, false, true]),
  cheatsAllowed: pick([undefined, false, true, true, true]),
  cheatReady: next(4) > 0,
  heroName: pick([undefined, 'Orrin', '<Sir> "Mullich" & \'co\'']),
  townName: pick([undefined, undefined, 'Castle']),
  selectedTownName: pick([undefined, undefined, 'Rampart']),
  onlineGame: next(3) === 0,
  turn: next(2) === 0,
  audioMuted: pick([undefined, false, false, true]),
  soundVolume: pick([undefined, 0, 80]),
  musicVolume: pick([undefined, 0, 80]),
  mapSettings: pick([
    undefined,
    ...speeds.map((moveTime) => ({ moveTime, enemyMoveTime: moveTime })),
    { moveTime: 100, enemyMoveTime: -1 },
  ]),
})

export const createStatus = ({ next, pick }) => ({
  phase: pick(['waiting', 'saving', 'saved', 'saved', 'error']),
  lastSaved: pick([null, 1735000000000, 1735030000000]),
  error: pick(errors),
  pending: next(2) === 0,
  interval: 10000,
  deferred: next(3) === 0,
})

const createSound = ({ pick }) => ({
  audioContext: pick([
    undefined,
    ...['running', 'suspended', 'closed'].map((state) => ({
      state,
      destination: {},
      addEventListener() {},
      removeEventListener() {},
      async resume() {
        this.state = pick(['running', 'running', 'suspended'])
      },
    })),
  ]),
})

export function createEngine(random, note) {
  const { next, pick } = random
  const call =
    (name) =>
    (...values) =>
      note(name, ...values)
  if (next(12) === 0) return undefined
  return {
    ...(next(8) ? { _vcmiMobileCommand: call('command') } : {}),
    ...(next(6) ? { _vcmiMobileEnable: call('enable') } : {}),
    ...(next(2) ? { _vcmiJoinHostedMatch: call('join') } : {}),
    ...(next(6) ? {} : { goonkTemporaryStorage: true }),
    SDL2: pick([undefined, createSound(random), createSound(random)]),
  }
}

export function createNotification({ pick }) {
  return class Notice {
    static permission = pick(['default', 'granted', 'denied'])
    static async requestPermission() {
      Notice.permission = pick(['granted', 'granted', 'denied'])
      return Notice.permission
    }
    close() {}
  }
}

const createStore = ({ pick }) => ({
  'heroes-goonk.audio-muted': pick([undefined, 'true', 'false']),
  'heroes-goonk.map-settings': pick([
    undefined,
    '{"moveTime":50,"hideEnemyMoves":true}',
  ]),
  'heroes-goonk.map-two-clicks': pick([undefined, 'true']),
  'heroes-goonk.battle-one-click': pick([undefined, 'true']),
  'heroes-goonk.default-battle-view': pick([undefined, 'vertical']),
})

export function fillStorage(random) {
  localStorage.clear()
  sessionStorage.clear()
  for (const [key, value] of Object.entries(createStore(random)))
    if (value !== undefined) localStorage.setItem(key, value)
}

export function trackListeners() {
  const added = []
  const owners = [globalThis, document]
  const natives = owners.map((owner) => owner.addEventListener)
  for (const [index, owner] of owners.entries())
    owner.addEventListener = (...listener) => {
      added.push([owner, listener])
      return natives[index].apply(owner, listener)
    }
  return () => {
    for (const [owner, listener] of added)
      owner.removeEventListener(...listener)
    globalThis.addEventListener = natives[0]
    delete document.addEventListener
  }
}

export function stubDialogs(note) {
  const { prototype } = HTMLDialogElement
  const kept = ['showModal', 'close'].map((name) => [name, prototype[name]])
  prototype.showModal = function showModal() {
    note('showModal')
    this.open = true
  }
  prototype.close = function close() {
    if (!this.open) return
    note('close')
    this.open = false
    this.dispatchEvent(new Event('close'))
  }
  return () => {
    for (const [name, native] of kept)
      if (native) prototype[name] = native
      else delete prototype[name]
  }
}

export const setServiceWorker = (value) =>
  Object.defineProperty(navigator, 'serviceWorker', {
    configurable: true,
    value,
  })

export function refuseStorage({ next }) {
  const { prototype } = Storage
  const { getItem, setItem } = prototype
  const refuse = () => {
    throw new DOMException('Refused', 'SecurityError')
  }
  if (next(6) === 0) prototype.setItem = refuse
  if (next(12) === 0) prototype.getItem = refuse
  return () => Object.assign(prototype, { getItem, setItem })
}
