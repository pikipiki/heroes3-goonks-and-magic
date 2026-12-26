import {
  describe,
  onStage,
  releaseScreen,
  send,
  series,
  speak,
} from '../dom-inputs.mjs'
import { dismissalScenes, skipScenes } from '../hero-command-scenes.mjs'
import { answers, createState } from '../hero-exchange-inputs.mjs'
import { exchangeScenes, playScenes } from '../hero-scenes.mjs'
import { createRandom } from '../inputs.mjs'
import { createClock, settle } from '../virtual-clock.mjs'

const generatedId = /ui-menu-\d+|_r_[a-z0-9]+_/g
const drawn = (stage) => {
  const [markup, controls] = describe(stage)
  const stable = markup
    .replaceAll(generatedId, 'generated')
    .replaceAll('Mui-focusVisible ', '')
  return [stable, controls]
}
const source = { name: 'frame', width: 1600, height: 900 }

const pressIn =
  (stage, { next, pick }) =>
  (selector) => {
    const button = pick([...stage.querySelectorAll(selector)])
    if (button && next(3)) button.focus()
    button?.click()
  }

const chain =
  (...actions) =>
  async () => {
    for (const action of actions) {
      await action()
      await settle()
    }
  }

function orderSteps(random, { clock, panel, stage }, receive) {
  const press = pressIn(stage, random)
  const choose = () => press('[data-exchange-slot]:not(:disabled)')
  const receiving = () => press('[data-exchange-slot].can-receive')
  const confirm = () => press('[data-exchange-confirm]')
  const actionsMenu = () => press('[data-exchange-actions]')
  const inMenu = (name) =>
    chain(choose, actionsMenu, () => press(`[data-exchange-${name}]`))
  const type = () => {
    const field = panel.querySelector('[data-exchange-quantity]')
    if (!field) return
    field.focus()
    field.value = random.pick(['', '0', '1', '2', '2.5', '39', '99'])
    send(field, 'input')
  }
  const answer = chain(
    () => press('.MuiDialogActions-root button'),
    () => clock.runUntil(clock.now + 400),
  )
  return [
    ...Array(4).fill(choose),
    ...Array(4).fill(receiving),
    ...Array(4).fill(confirm),
    ...Array(4).fill(chain(choose, receiving, confirm)),
    chain(choose, receiving, confirm, receive),
    chain(choose, receiving, confirm, receive),
    chain(choose, receiving, choose),
    ...Array(4).fill(receive),
    () => press('[data-exchange-tab=troops]'),
    () => press('[data-exchange-tab]'),
    () => press('[data-exchange-reset]'),
    () => press('[data-exchange-reset]'),
    ...Array(3).fill(inMenu('split')),
    inMenu('details'),
    inMenu('dismiss'),
    inMenu('dismiss'),
    chain(inMenu('dismiss'), answer),
    chain(() => press('[data-exchange-skip]'), answer),
    chain(
      choose,
      actionsMenu,
      () => press('[data-exchange-split]'),
      receiving,
      confirm,
    ),
    () => press('[data-exchange-qty-delta]'),
    () => press('[data-exchange-qty-delta="1"]'),
    type,
    type,
    () => press('[data-exchange-details]'),
    ...['skip', 'skip', 'skip', 'close', 'close', 'cancel-finish'].map(
      (name) => () => press(`[data-exchange-${name}]`),
    ),
    () => press('[data-exchange-commit-joined]'),
    () => press('[data-exchange-commit-finish]'),
    ...Array(6).fill(answer),
    () => press('[data-exchange-advice]'),
    () => press('[data-exchange-advice]'),
    () => press('[data-advice-select]'),
    () => press('[data-advice-select]'),
    () => press('[data-advice-close]'),
    () => press('h2,h3,p,header'),
  ]
}

function createSteps(random, parts) {
  const { clock, exchange, journal, panel, view } = parts
  const { next, pick } = random
  const show = (state) => {
    view.state = state
    exchange.update(state)
  }
  const change = (action) => {
    const state = structuredClone(view.state)
    if (state.heroExchange) action(state.heroExchange, state)
    show(state)
  }
  const receive = () => {
    const [action, ...values] = view.order ?? []
    if (answers[action])
      change((exchanged) => answers[action](exchanged, values))
    view.order = null
  }
  const pass = (duration) => () => clock.runUntil(clock.now + duration)
  return [
    ...orderSteps(random, parts, receive),
    () => exchange.update(view.state),
    () => exchange.update(view.state),
    () => change((exchanged, state) => (state.turn = !state.turn)),
    () => change(({ heroes }) => (heroes[next(2)].id = pick([21, 24, 25]))),
    () =>
      change(({ heroes }) => (heroes[next(2)].army.slots[next(7)].count = 5)),
    () => change((exchanged) => (exchanged.classicOnly = !next(2))),
    () => change((exchanged) => (exchanged.joining = !next(2))),
    () => show(createState(random)),
    () => show({ mode: pick(['map', 'hero']) }),
    () => show({ ...createState(random), heroExchange: { heroes: [{}] } }),
    () => exchange.showMobile(),
    () => exchange.showMobile(),
    ...Array(3).fill(() => {
      const mode = pick(['map', 'map', 'map', 'hero'])
      const campaignPending = !!next(4)
      journal.push(exchange.hold({ mode, campaignPending }))
    }),
    ...Array(2).fill(() => journal.push(exchange.paint(source))),
    () => {
      const parts = panel.querySelectorAll(
        '.exchange-inventories,.exchange-inventories > section,.exchange-troop-grid',
      )
      for (const part of parts) part.scrollTop = next(90)
    },
    () => pick([...panel.querySelectorAll('button')])?.focus(),
    ...[1, 500, 3999, 4000, 4000, 4001, 7999, 8000, 8000, 8001].map(pass),
  ]
}

function record(journal) {
  const { prototype } = HTMLCanvasElement
  const native = prototype.getContext
  prototype.getContext = function getContext() {
    const target = Object.entries({ ...this.dataset })
    return new Proxy(
      {},
      {
        get: (context, name) =>
          name === 'getImageData'
            ? () => ({ data: [] })
            : (first, ...rest) =>
                journal.push([target, name, first?.name ?? first, ...rest]),
        set: () => true,
      },
    )
  }
  const dialog = HTMLDialogElement.prototype
  const { close, showModal } = dialog
  dialog.showModal = function show() {
    this.open = true
    journal.push('modal')
  }
  dialog.close = function hide(value = '') {
    if (!this.open) return
    this.open = false
    this.returnValue = value
    send(this, 'close')
  }
  const refused = (error) => journal.push(['refused', error.name])
  process.on('unhandledRejection', refused)
  return () => {
    prototype.getContext = native
    Object.assign(dialog, { close, showModal })
    process.off('unhandledRejection', refused)
  }
}

const scrollsOf = (panel) =>
  [
    ...panel.querySelectorAll(
      '.exchange-inventories,.exchange-inventories > section,.exchange-troop-grid',
    ),
  ].map(({ scrollTop }) => scrollTop)

async function play(module, seed, address, scene) {
  const random = createRandom(seed * 7919)
  const journal = []
  const clock = createClock()
  const restoreClock = clock.install({
    setInterval: () => 0,
    clearInterval: () => {},
    requestAnimationFrame: (action) => clock.plan(16, action),
  })
  const release = record(journal)
  speak(random)
  try {
    return await onStage('<div class="mobile-play"></div>', async (stage) => {
      const view = { state: scene?.state ?? createState(random), order: null }
      const immediate = !random.next(4)
      const exchange = module.createHeroExchange({
        root: stage,
        command(...order) {
          journal.push([clock.now, ...order])
          view.order = order
          if (!immediate || !answers[order[0]]) return
          const state = structuredClone(view.state)
          answers[order[0]](state.heroExchange, order.slice(1))
          view.order = null
          view.state = state
          exchange.update(state)
        },
        refresh: () => journal.push(['refresh', exchange.classic]),
        portrait: (unit) =>
          `<canvas data-creature-portrait="${unit.id}"></canvas>`,
      })
      exchange.update(view.state)
      const panel = stage.querySelector('.hero-exchange-page') ?? stage
      const parts = { clock, exchange, journal, panel, stage, view }
      const steps = scene?.steps(parts) ?? createSteps(random, parts)
      const length = scene ? steps.length : 24
      for (let step = 0; step < length; step++) {
        try {
          await (scene ? steps[step] : random.pick(steps))()
        } catch (error) {
          journal.push(error.name)
        }
        await settle()
        await settle()
        journal.push(clock.now, exchange.classic, { ...stage.dataset })
        journal.push(scrollsOf(panel), drawn(stage))
      }
      await clock.runUntil(clock.now + 10_000)
      journal.push(drawn(stage))
      exchange.update({ mode: 'map' })
      journal.push(drawn(stage))
      return journal
    })
  } finally {
    release()
    restoreClock()
    await releaseScreen(address)
    await settle()
  }
}

export default function* exchangeCases() {
  yield [
    'first focus',
    async (module, address) => {
      await play(module, 1, address)
    },
  ]
  yield* series(120, play)
  yield* playScenes('quantity', exchangeScenes, play)
  yield* playScenes('dismissal', dismissalScenes, play)
  yield* playScenes('skip', skipScenes, play)
}
