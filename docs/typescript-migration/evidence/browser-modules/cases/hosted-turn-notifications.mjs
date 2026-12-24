import {
  describe,
  onStage,
  releaseScreen,
  send,
  series,
} from '../dom-inputs.mjs'
import { createRandom } from '../inputs.mjs'
import { createClock } from '../virtual-clock.mjs'
import {
  chooseAnswer,
  createServiceWorker,
  matches,
  shortCodes,
  stubPrototypes,
} from '../hosted-answers.mjs'

const relay = 'https://relay.example/hosted/turn'
const pool = 'https://pool.example/hosted/turn'
const publicKey = 'AQID-_8'
const storageKey = 'heroes-goonk.hosted-seat'
const longCode = 'a'.repeat(43)
const typedCodes = [
  'ABCD',
  'wxyz',
  'AABC',
  '#abc123',
  'seat-0000-0001',
  longCode,
  '',
  'none',
]
const engineSteps = [
  [['open'], ['state', 5], ['state', 6, true]],
  [['open'], ['state', 5], ['state', 6, true]],
  [['open'], ['state', 5], ['state', 6, true]],
  [['open'], ['state', 1], ['state', 0]],
  [['open'], ['state', 6, false], ['close']],
  [['state', undefined], ['close'], ['state', 0]],
  [['error'], ['state', 0]],
  [['open']],
  [],
]

const createSeat = ({ next, pick }) => ({
  endpoint: pick([pool, pool, pool, relay, 'https://other.example/']),
  matchId: pick([...matches, ...matches, 'broken']),
  token: pick([...shortCodes, ...shortCodes, longCode, 'broken']),
  name: pick([undefined, 'Alpha', '<Beta>']),
  players: pick([undefined, 2, 4]),
  ...(next(9) ? {} : { extra: true }),
})

function storeSeats(random) {
  const { next, pick } = random
  localStorage.clear()
  const seats = Array.from({ length: next(4) }, () => createSeat(random))
  const stored = pick([seats, seats, seats, seats[0], null, 'none', {}])
  if (stored !== undefined && next(8))
    localStorage.setItem(storageKey, JSON.stringify(stored))
  if (!next(20)) localStorage.setItem(storageKey, '{broken')
}

function createNetwork(random, clock, journal) {
  const { next, pick } = random
  return (url, { method = 'GET', body, signal, ...options } = {}) => {
    const address = new URL(url)
    journal.push([
      clock.now,
      method,
      address.href,
      body,
      Boolean(signal),
      options,
    ])
    const answer = chooseAnswer(random, { method, address, body })
    const status = pick([
      ...Array(12).fill(200),
      401,
      401,
      403,
      404,
      404,
      409,
      502,
      503,
    ])
    const failure = pick([
      ...Array(20).fill(null),
      new Error('offline'),
      new TypeError('network'),
    ])
    return new Promise((resolve, reject) => {
      signal?.addEventListener('abort', () => reject(signal.reason))
      clock.plan(pick([0, 0, 100, 900, 4000, 12000]), () => {
        if (failure) reject(failure)
        else
          resolve({
            ok: status < 300,
            status,
            text: async () => 'ok',
            json: async () => {
              if (!next(20)) throw new SyntaxError('broken answer')
              return structuredClone(answer)
            },
          })
      })
    })
  }
}

function createEngine(random, clock, journal) {
  const { next, pick } = random
  const listeners = {}
  const websocket = {
    url: 'ws://default',
    subprotocol: 'binary',
    on(event, handler) {
      journal.push(['listener', event, Boolean(handler)])
      listeners[event] = handler
    },
  }
  function apply([kind, sessionState, onlineGame]) {
    journal.push([clock.now, 'engine', kind, sessionState])
    if (kind !== 'state') {
      listeners[kind]?.()
      return
    }
    const detail = { sessionState, onlineGame }
    globalThis.goonkGameMenuState = { native: detail }
    window.dispatchEvent(new CustomEvent('goonk-state', { detail }))
  }
  function join() {
    const { url, subprotocol } = websocket
    journal.push([clock.now, 'join', url, subprotocol])
    if (!next(12)) throw new Error('engine')
    let delay = 0
    for (const step of pick(engineSteps)) {
      delay += pick([0, 50, 400, 2000])
      clock.plan(delay, () => apply(step))
    }
  }
  return { websocket, _vcmiJoinHostedMatch: join }
}

function stubPage(random, clock, journal) {
  const { next, pick } = random
  let identity = 0
  const nativeInfo = console.info
  const restorePrototypes = stubPrototypes(journal)
  const writeText = async (text) => {
    journal.push(['clipboard', text])
    if (!next(3)) throw new Error('denied')
  }
  const restore = clock.install({
    fetch: createNetwork(random, clock, journal),
    crypto: { randomUUID: () => `${++identity}`.padStart(12, 'uuid-') },
    requestAnimationFrame: (action) => clock.plan(16, action),
    cancelAnimationFrame: () => {},
    navigator: {
      clipboard: { writeText },
      serviceWorker: next(6) ? createServiceWorker(random, journal) : undefined,
    },
    Notification: pick([
      undefined,
      { permission: 'default' },
      { permission: 'default' },
      { permission: 'denied' },
    ]),
    Module: next(10) ? createEngine(random, clock, journal) : {},
    goonkGameMenuState: undefined,
  })
  console.info = (...values) => journal.push(['info', ...values])
  return () => {
    restore()
    restorePrototypes()
    console.info = nativeInfo
    history.replaceState(null, '', '/')
    localStorage.clear()
    sessionStorage.clear()
  }
}

function createSteps(random, stage, view, press) {
  const { next, pick } = random
  const pressOne = (selector) => () => {
    const buttons = [...stage.querySelectorAll(selector)]
    if (buttons.length) press(pick(buttons))
  }
  const type = () => {
    const field = stage.querySelector('[data-hosted-seat-code]')
    if (!field) return
    field.value = pick(typedCodes)
    send(field, pick(['input', 'change']))
  }
  const chooseScenario = () => {
    const select = stage.querySelector('label > select')
    if (!select) return
    select.selectedIndex = next(select.options.length)
    send(select, 'change')
  }
  const cancel = () => {
    const dialog = stage.querySelector('.hosted-delete-dialog')
    if (dialog) send(dialog, 'cancel')
  }
  const main = '.hosted-match-settings > .hosted-match-actions > button'
  return [
    pressOne(main),
    pressOne(main),
    pressOne('[data-saved-id]'),
    pressOne('[data-saved-id]'),
    pressOne('.hosted-saved-actions > .primary'),
    pressOne('.hosted-saved-actions > .primary'),
    pressOne('[data-hosted-play]'),
    pressOne('[data-hosted-play]'),
    pressOne('[data-code-kind]'),
    pressOne('[aria-describedby^=hosted-turn-alerts]'),
    pressOne('[aria-describedby^=hosted-turn-alerts]'),
    pressOne('[data-delete-confirm]'),
    pressOne('[data-delete-confirm],[data-delete-cancel]'),
    pressOne('.hosted-saved-actions .hosted-delete'),
    pressOne('.hosted-personal-code button'),
    pressOne('button'),
    type,
    type,
    type,
    chooseScenario,
    cancel,
    () => view.back(),
  ]
}

function createPress(controller, journal) {
  return (button) => {
    if (button.disabled) return
    try {
      journal.push([button.textContent, controller.activate(button)])
    } catch (error) {
      journal.push(error.name)
    }
  }
}

async function runPage(module, random, clock, journal, stage) {
  const { next, pick } = random
  const requested = pick([null, null, matches[0], matches[1]])
  journal.push(
    module.requestedHostedMatch(`?match=${requested ?? 'broken'}`),
    module.requestedHostedMatch(),
  )
  const controller = module.mountHostedTurnNotifications(
    stage,
    {
      endpoint: next(20) ? relay : '',
      poolEndpoint: next(8) ? pool : undefined,
      publicKey,
    },
    () => pick(['fr', 'en']),
    () => {
      journal.push('joining')
      if (!next(8)) throw new Error('joining')
    },
    requested,
  )
  if (!controller) return journal.push('none')
  const press = createPress(controller, journal)
  const steps = createSteps(random, stage, controller, press)
  for (let step = 0; step < 30; step++) {
    journal.push(pick(steps)() ?? null)
    if (!next(150)) controller.dispose()
    if (!next(150)) stage.firstElementChild?.remove()
    await clock.runUntil(clock.now + pick([0, 0, 100, 1500, 16000, 100000]))
    journal.push([
      clock.now,
      describe(stage),
      localStorage.getItem(storageKey),
      location.search,
      Module?.websocket?.url,
      Module?.websocket?.subprotocol,
    ])
  }
  controller.dispose()
}

async function play(module, seed, address) {
  const random = createRandom(seed)
  const clock = createClock()
  const journal = []
  storeSeats(random)
  const restore = stubPage(random, clock, journal)
  const recordFailure = ({ name }) => journal.push(['unhandled', name])
  process.on('unhandledRejection', recordFailure)
  try {
    await onStage('', (stage) => runPage(module, random, clock, journal, stage))
    return journal
  } finally {
    await clock.runUntil(clock.now + 400000)
    process.off('unhandledRejection', recordFailure)
    restore()
    await releaseScreen(address)
  }
}

export default () => series(200, play)
