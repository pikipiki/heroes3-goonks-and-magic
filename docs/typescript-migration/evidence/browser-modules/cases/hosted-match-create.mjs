import {
  describe,
  onStage,
  releaseScreen,
  send,
  series,
} from '../dom-inputs.mjs'
import { createRandom } from '../inputs.mjs'
import { createClock, settle } from '../virtual-clock.mjs'

const castle = { id: 0, key: 'core:castle', name: 'Castle' }
const tower = { id: 1, key: 'core:tower', name: '<Tower>' }

function createScenario({ next, pick }, total, index) {
  return {
    id: `map-${total}-${index}`,
    name: pick(['Alpha', 'Çédille', '000 - x', undefined]),
    width: pick([36, 72]),
    height: pick([undefined, 72]),
    castles: next(6)
      ? Array.from({ length: total }, () =>
          pick([[castle, tower], [castle, tower], [castle], [], null]),
        )
      : undefined,
    seats: next(3)
      ? Array.from({ length: total }, (_unused, color) => ({
          color,
          human: color === 0 || next(4) > 0,
          computer: color > 0 && next(3) > 0,
        }))
      : undefined,
    fixedCastles: pick([undefined, [tower]]),
  }
}

function catalogueAnswer(random, total) {
  const { next, pick } = random
  if (!next(12)) return { scenarios: 'none' }
  return {
    scenarios: Array.from({ length: next(4) }, (_unused, index) =>
      createScenario(random, total, index),
    ),
    turnMinutes: pick([undefined, [0, 0.5, 3], [3, 5], []]),
  }
}

const matchAnswer = ({ pick }) =>
  pick([
    { matchId: 'one', hostToken: 'TOKEN-A', roomCode: 'ROOM-A' },
    { matchId: 'two', hostToken: 'ROOM-B', roomCode: 'ROOM-B' },
    {
      matchId: 'three',
      codes: [
        { seat: 0, code: 'SEAT-0' },
        { seat: 1, code: 'SEAT-1' },
        { seat: 9, code: 'SEAT-9' },
      ],
    },
    { matchId: 'four', hostToken: 'TOKEN-D' },
    { hostToken: 'TOKEN-E', codes: [] },
    { error: 'full' },
    { error: 'rate-limit' },
    null,
  ])

function createNetwork(random, clock, journal) {
  const { next, pick } = random
  return (url, { method = 'GET', body, headers, credentials, redirect }) => {
    const address = new URL(url)
    journal.push([
      clock.now,
      method,
      address.href,
      body,
      headers,
      credentials,
      redirect,
    ])
    const total = Number(address.searchParams.get('players'))
    const answer =
      method === 'POST' ? matchAnswer(random) : catalogueAnswer(random, total)
    const status = pick([200, 200, 200, 200, 200, 409, 503])
    const broken = !next(15)
    return new Promise((resolve, reject) => {
      clock.plan(pick([0, 100, 4000, 5000, 9000]), () => {
        if (broken) reject(new Error('offline'))
        else
          resolve({
            ok: status < 300,
            status,
            json: async () => {
              if (!next(20)) throw new SyntaxError('broken answer')
              return structuredClone(answer)
            },
          })
      })
    })
  }
}

function stubPage(random, clock, journal) {
  const { next } = random
  const { prototype } = HTMLDialogElement
  prototype.showModal = function showModal() {
    this.open = true
  }
  prototype.close = function close() {
    if (!this.open) return
    this.open = false
    this.dispatchEvent(new Event('close'))
  }
  let identity = 0
  const writeText = (text) => {
    journal.push(['clipboard', String(text)])
    return next(3) ? Promise.resolve() : Promise.reject(new Error('denied'))
  }
  const nativeRandom = Math.random
  Math.random = () => next(100) / 100
  const restore = clock.install({
    fetch: createNetwork(random, clock, journal),
    crypto: { randomUUID: () => `request-${++identity}` },
    navigator: next(4) ? { clipboard: { writeText } } : {},
  })
  return () => {
    restore()
    Math.random = nativeRandom
    delete prototype.showModal
    delete prototype.close
  }
}

function createSteps({ next, pick }, stage, press) {
  const pressOne = (selector) => () => {
    const buttons = [...stage.querySelectorAll(selector)]
    if (buttons.length) press(pick(buttons))
  }
  const change = (selector, action, name) => () => {
    const field = stage.querySelector(selector)
    if (!field) return
    action(field)
    send(field, name)
  }
  const anyOption = (field) => {
    field.selectedIndex = next(field.options.length)
  }
  return [
    pressOne('[data-create-match=submit]'),
    pressOne('[data-create-match=submit]'),
    pressOne('[data-create-match=submit]'),
    pressOne('[data-create-match]'),
    pressOne('[data-create-map]'),
    pressOne('[data-create-map]'),
    pressOne('[data-choice-value]'),
    pressOne('[data-choice-value]'),
    pressOne('[data-castle-role]'),
    pressOne('[data-castle-seat],[data-castle-choice]'),
    pressOne('[data-picker-close],[data-castle-close],[data-filter-reset]'),
    pressOne('button'),
    change('[data-create-players]', anyOption, 'change'),
    change('[data-create-timer]', anyOption, 'change'),
    change(
      '[data-create-cheats]',
      (field) => {
        field.checked = !field.checked
      },
      'change',
    ),
    change('select[data-filter=humans]', anyOption, 'change'),
    change('select[data-filter=computers]', anyOption, 'change'),
    change(
      'input[type=search]',
      (field) => {
        field.value = pick(['', 'a', 'absent'])
      },
      'input',
    ),
  ]
}

function recordLaunch({ next }, journal) {
  return async () => {
    journal.push('launch')
    if (!next(4)) await Promise.reject(new Error('launch'))
  }
}

async function finishRendering(clock) {
  for (let turn = 0; turn < 5; turn++) {
    await settle()
    await clock.runUntil(clock.now)
  }
}

async function runPage(module, random, clock, journal, stage) {
  const { next, pick } = random
  const open = document.createElement('button')
  stage.append(open)
  const root = document.createElement('div')
  stage.append(root)
  const activate = module.mountHostedMatchCreation(
    root,
    open,
    pick([undefined, ...Array(9).fill('https://relay.example/turn')]),
    !next(2),
    (...values) => {
      journal.push(['created', ...values])
      if (!next(8)) throw new Error('notification')
    },
    recordLaunch(random, journal),
  )
  if (!activate) return journal.push('none')
  const press = (button) => {
    try {
      journal.push([button.textContent, activate(button)])
    } catch (error) {
      journal.push(error.name)
    }
  }
  const steps = createSteps(random, stage, press)
  press(open)
  await clock.runUntil(pick([0, 5000, 20000]))
  for (let step = 0; step < 24; step++) {
    if (next(30)) pick(steps)()
    else press(open)
    if (!next(60)) root.remove()
    await clock.runUntil(clock.now + pick([0, 0, 100, 5000, 20000]))
    await finishRendering(clock)
    journal.push([clock.now, describe(stage)])
  }
  return journal
}

async function play(module, seed, address) {
  const random = createRandom(seed)
  const clock = createClock()
  const journal = []
  const previews = new URL('./scenario-preview.mjs', address)
  const nativeFetch = globalThis.fetch
  globalThis.fetch = async () => ({
    ok: true,
    json: async () => ({ previews: {} }),
  })
  await (await import(previews)).warmScenarioPreviews()
  globalThis.fetch = nativeFetch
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

export default () => series(150, play)
