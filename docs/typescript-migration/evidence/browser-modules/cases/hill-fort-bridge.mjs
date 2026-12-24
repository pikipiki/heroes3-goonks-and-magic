import { describe, onStage, series } from '../dom-inputs.mjs'
import { createRandom, sample } from '../inputs.mjs'
import { stubGlobals } from '../virtual-clock.mjs'

const unit = (slot) => ({
  slot,
  name: `Troop ${slot}`,
  count: 4,
  available: slot !== 2,
  targetName: `Elite ${slot}`,
  cost: [0, 0, 0, 0, 0, 0, 100 * slot],
  rect: { x: 10 * slot, y: 20, w: 58, h: 64 },
})
const quotes = [41, 42].map((hash) => ({
  title: 'Hill Fort',
  hash,
  armyId: 5,
  units: [0, 1, 2].map(unit),
}))
const states = {
  mode: ['dialog', 'dialog', 'dialog', 'dialog', 'dialog', 'map'],
  windowToken: [7, 7, 7, 7, 7, 8, 'seven', null],
  dialogKind: [undefined, undefined, undefined, undefined, 'town'],
  dialogPresentation: [undefined, undefined, undefined, undefined, {}],
  turn: [true],
  resources: [[0, 0, 0, 0, 0, 0, 1000]],
}
const answers = {
  windowToken: [7, 7, 7, 7, 8],
  action: [0, 0, 1, 2],
  quote: [...quotes, ...quotes, undefined],
  operation: [undefined, { hash: 41, armyId: 5, status: 'done' }],
}

function play(module, seed) {
  const random = createRandom(seed)
  const { next, pick } = random
  let now = 0
  const journal = []
  const signals = new EventTarget()
  const engine = {
    _vcmiMobileHillFort: (...request) => journal.push([now, ...request]),
  }
  const restore = stubGlobals({
    addEventListener: (...listener) => signals.addEventListener(...listener),
    performance: { now: () => now },
    Module: engine,
  })
  const announce = (name, detail) =>
    signals.dispatchEvent(new CustomEvent(name, { detail }))
  try {
    return onStage(
      '<div class="mobile-play"></div><nav class="mobile-nav">Actions</nav>',
      (stage) => {
        let state = { mode: 'dialog', windowToken: 7, turn: true }
        const bridge = module.createHillFortBridge({
          root: stage,
          getState: () => state,
        })
        const paint = () => journal.push(bridge.paint({ width: 1, height: 1 }))
        const upgrade = () => {
          state = { ...state, mode: 'dialog', windowToken: 7, turn: true }
          state.resources = [0, 0, 0, 0, 0, 0, 1000]
          globalThis.Module = engine
          paint()
          announce('goonk-hill-fort', {
            windowToken: 7,
            action: 0,
            quote: quotes[0],
            operation: { hash: 41, armyId: 5, status: 'done' },
          })
          paint()
          stage.querySelector('input:enabled')?.click()
          for (const name of ['upgrade', 'confirm'])
            stage.querySelector(`[data-hill-fort-${name}]`)?.click()
          paint()
        }
        const steps = [
          upgrade,
          paint,
          paint,
          paint,
          () => (now += pick([1, 159, 160, 500])),
          () => announce('goonk-hill-fort', sample(answers, random)),
          () =>
            announce('goonk-hill-fort', {
              windowToken: 7,
              action: pick([0, 0, 1, 2]),
              quote: pick(quotes),
              operation: pick([
                undefined,
                { hash: 41, armyId: 5, status: 'done', completedSteps: 1 },
              ]),
            }),
          () => (state = sample(states, random)),
          () => (state = { ...state, mode: 'dialog', windowToken: 7 }),
          () => announce('goonk-state', { windowToken: pick([7, 7, 7, 8]) }),
          () => {
            const [...controls] = stage.querySelectorAll('button,input')
            if (controls.length) pick(controls).click()
          },
          () => {
            if (!next(4))
              globalThis.Module = pick([engine, engine, {}, undefined])
          },
        ]
        for (let step = 0; step < 40; step++) {
          pick(steps)()
          journal.push(describe(stage))
        }
        state = { mode: 'map' }
        bridge.paint({})
        return [journal, describe(stage)]
      },
    )
  } finally {
    restore()
  }
}

export default () => series(400, play)
