import {
  describe,
  onStage,
  releaseScreen,
  send,
  speak,
} from '../dom-inputs.mjs'
import { createServiceWorker, matches } from '../hosted-answers.mjs'
import { createRandom } from '../inputs.mjs'
import {
  createEngine,
  createNotification,
  createState,
  createStatus,
  files,
  hostedSettings,
  fillStorage,
  refuseStorage,
  setServiceWorker,
  stubDialogs,
  trackListeners,
} from '../menu-inputs.mjs'
import { createClock, settle } from '../virtual-clock.mjs'

const markups = [
  '',
  '<div id="mobile-viewport"></div>',
  '<div id="mobile-app"><header><span class="mobile-brand">Heroes</span></header><section id="mobile-viewport"></section></div>',
  '<div id="mobile-app"></div>',
  '<button id="game-menu-toggle">Known</button>',
]
async function finishWork() {
  for (let turn = 0; turn < 12; turn++) await settle()
}

const emit = (name, detail) =>
  window.dispatchEvent(new CustomEvent(name, { detail }))
const menu = () => document.querySelector('#game-menu')

function createAnswers(random, note) {
  const { pick } = random
  return {
    list: async (root) => {
      note('list', root)
      await settle()
      if (pick([false, false, false, true])) throw new Error('No storage')
      return pick([files, files, {}])
    },
  }
}

function pressPage({ pick }, names) {
  const button = menu()?.querySelector(`[data-menu="${pick(names)}"]`)
  button?.click()
}

function changeControl({ next, pick }) {
  const selector = 'select,input[type=checkbox]'
  const [...fields] = menu()?.querySelectorAll(selector) ?? []
  const field = pick(fields)
  if (!field || field.disabled) return
  if (next(3) === 0) field.focus()
  if (field.type === 'checkbox') field.click()
  else {
    field.selectedIndex = next(field.options.length)
    send(field, 'change')
  }
}

function touch({ next, pick }) {
  const [...buttons] = document.querySelectorAll('#game-menu button,button')
  const button = pick(buttons)
  if (!button) return
  const point = { bubbles: true, cancelable: true, pointerId: 1, button: 0 }
  const fire = (name, values = {}) =>
    button.dispatchEvent(
      Object.assign(
        new MouseEvent(name, { ...point, clientX: 3, clientY: 3, ...values }),
        { pointerId: 1, pointerType: 'touch' },
      ),
    )
  fire('pointerdown')
  if (next(4)) fire('pointerup')
  else fire('pointercancel')
  fire('click', { detail: 1 })
}

const pages = [
  'settings',
  'cheats',
  'storage',
  'new-game',
  'hosted-match',
  'save',
]
const inner = [
  'back',
  'back',
  'sound',
  'sound',
  'turn-notifications',
  'confirm-new-game',
  'storage-help',
  'manage-storage',
  'close',
]

const createSurroundings = ({ next, pick }, note) => [
  () => {
    window.goonkHostedAlerts = pick(hostedSettings)
  },
  () => {
    window.goonkMobileActive = pick([undefined, false, true])
  },
  () => {
    const field = menu()?.querySelector('button')
    const event = new KeyboardEvent('keydown', {
      key: pick(['a', 'Escape']),
      bubbles: true,
      cancelable: true,
    })
    if (field && next(2)) field.focus()
    field?.dispatchEvent(event)
    note('key', event.defaultPrevented)
  },
]

function createSteps(random, { clock, note, timers }) {
  const { next, pick } = random
  const open = () => document.querySelector('#game-menu-toggle')?.click()
  const state = () => emit('goonk-state', createState(random))
  const show = () => {
    if (!menu()?.open) open()
  }
  const visit = (name) => {
    show()
    pressPage(random, ['back'])
    pressPage(random, [name])
  }
  const page = () => visit(pick(pages))
  const change = () => {
    if (menu()?.dataset.page !== 'settings') visit('settings')
    changeControl(random)
  }
  const act = () => {
    const name = pick(inner)
    if (['sound', 'turn-notifications'].includes(name)) visit('settings')
    if (name === 'manage-storage') visit('storage')
    if (name === 'confirm-new-game') visit('new-game')
    pressPage(random, [name])
  }
  const save = async () => {
    show()
    emit('goonk-state', { ...createState(random), mode: 'map', day: 2 })
    pressPage(random, ['back'])
    pressPage(random, ['save'])
    emit('goonk-autosave-status', createStatus(random))
    if (next(2)) await finishWork()
    emit('goonk-autosave-status', createStatus(random))
  }
  const anyButton = () => {
    const [...buttons] = menu()?.querySelectorAll('button') ?? []
    pick(buttons)?.click()
  }
  const cheat = () => {
    const [...cheats] = menu()?.querySelectorAll('[data-cheat]') ?? []
    pick(cheats)?.click()
  }
  const showCheats = () => {
    pressPage(random, ['cheats'])
    cheat()
  }
  return [
    ...[open, open, open, state, state, state, state],
    ...[page, page, page, page, act, act, act, act, act, cheat, showCheats],
    ...[anyButton, anyButton, save, save],
    ...[change, change, change, change, change],
    () => visit('settings'),
    () => visit('hosted-match'),
    () => touch(random),
    () => emit('goonk-autosave-status', createStatus(random)),
    () => emit('goonk-autosave-status', createStatus(random)),
    () => {
      speak(random)
      emit('goonk-language')
    },
    () => emit('goonk-open-hosted-match'),
    () => emit('goonk-mobile-mounted'),
    () => menu()?.close(),
    () => menu() && send(menu(), 'close'),
    () => {
      for (const timer of [...timers.values()]) timer()
    },
    () => clock.runUntil(clock.now + pick([1, 300, 1000, 4000])),
    ...createSurroundings(random, note),
    () => send(window.document, 'visibilitychange'),
  ]
}

const summary = () => {
  const { goonkGameMenuState: shared } = window
  return shared && [shared.muted, shared.ready, shared.native?.mode]
}

function createWorld(random, { clock, note, timers }) {
  const { next, pick } = random
  let order = 0
  window.Module = createEngine(random, note)
  window.goonkAutosaveStatus = pick([undefined, { phase: 'saving' }])
  window.goonkGameMenuState = undefined
  globalThis.opfsDouble = createAnswers(random, note)
  const match = pick(['', '', '?match=none', `?match=${matches[0]}`])
  history.replaceState(null, '', `/${match}`)
  fillStorage(random)
  return {
    goonkMobileActive: pick([undefined, false, false, true]),
    goonkHostedAlerts: pick(hostedSettings),
    matchMedia: () => ({ matches: next(3) === 0 }),
    Notification: createNotification(random),
    fetch: async (address) => {
      note('fetch', String(address))
      throw new TypeError('No network')
    },
    setInterval: (action, delay) => {
      note('interval', delay)
      timers.set(++order, action)
      return order
    },
    clearInterval: (timer) => {
      note('stop', timer)
      timers.delete(timer)
    },
    requestAnimationFrame: (action) => clock.plan(16, action),
  }
}

async function useMenu(random, tools, address) {
  const { next, pick } = random
  const { note, clock, journal } = tools
  const waiting = next(6) === 0
  if (waiting)
    Object.defineProperty(document, 'readyState', {
      configurable: true,
      value: 'loading',
    })
  await import(`${address}?menu=${++openedMenus}`)
  if (waiting) {
    delete document.readyState
    note(describe(document.body))
    document.dispatchEvent(new Event('DOMContentLoaded'))
  }
  const steps = createSteps(random, tools)
  const look = () => note(describe(document.body), summary())
  look()
  if (next(5)) emit('goonk-state', createState(random))
  if (next(5)) document.querySelector('#game-menu-toggle')?.click()
  for (let turn = 0; turn < 30; turn++) {
    try {
      await pick(steps)()
    } catch (error) {
      note('refused', error.name)
    }
    await finishWork()
    look()
  }
  await clock.runUntil(clock.now + 9000)
  look()
  note('stored', Object.entries({ ...localStorage }))
  return journal
}

let openedMenus = 0

async function play(module, seed, address) {
  const random = createRandom(seed)
  const clock = createClock()
  const journal = []
  const note = (...event) => journal.push([clock.now, ...event])
  const tools = { clock, note, journal, timers: new Map() }
  const restore = clock.install(createWorld(random, tools))
  const releaseListeners = trackListeners()
  const releaseDialogs = stubDialogs(note)
  const releaseStorage = refuseStorage(random)
  setServiceWorker(createServiceWorker(random, journal))
  const noteError = (event) => note('page error', event.error?.name)
  window.addEventListener('error', noteError)
  window.addEventListener('goonk-save-now', () => note('save now'))
  speak(random)
  try {
    return await onStage(random.pick(markups), () =>
      useMenu(random, tools, address),
    )
  } finally {
    releaseListeners()
    releaseDialogs()
    releaseStorage()
    setServiceWorker(undefined)
    restore()
    await releaseScreen(address)
  }
}

export function prepare() {
  window.matchMedia = () => ({ matches: false })
  const known = document.createElement('i')
  known.id = 'game-menu-toggle'
  document.body.append(known)
}

function* gameMenuCases() {
  for (let seed = 1; seed <= 100; seed++)
    yield [`series ${seed}`, (module, address) => play(module, seed, address)]
}

export default Object.assign(gameMenuCases, { apart: true })
