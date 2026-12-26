import { createRandom } from '../inputs.mjs'
import { createClock } from '../virtual-clock.mjs'

const actions = Array.from({ length: 60 }, (_, action) => action)
const frequent = [22, 22, 39, 39, 5, 32, 56]
const modes = ['map', 'town', 'battle', 'dialog', 'menu', 'load', undefined]

function createButton(journal, clock, name) {
  let disabled = false
  const note = (...event) => journal.push([clock.now, name, ...event])
  return {
    name,
    isConnected: true,
    get disabled() {
      return disabled
    },
    set disabled(value) {
      note('disabled', value)
      disabled = value
    },
    setAttribute: (...attribute) => note('set', ...attribute),
    removeAttribute: (attribute) => note('remove', attribute),
  }
}

const createState = ({ next, pick }) => ({
  mode: pick(modes),
  selectedMap: pick([undefined, 'one', 'two']),
  selectedIndex: next(2),
  recruitAmount: next(2),
  buildings: pick([
    undefined,
    [{ id: 1, built: true }, { id: 2 }],
    [{ id: 1 }, { id: 2, built: true }],
  ]),
  resources: pick([undefined, [1, 2], [2, 1]]),
  recruitUnit: pick([undefined, null, { id: 1 }, { id: 2 }]),
  recruitMaximum: next(2),
  spellbook: pick([
    undefined,
    null,
    { page: 0, school: 1, spells: [{ id: 3 }] },
    { page: 1, school: 1, spells: [{ id: 3 }] },
    { page: 0, school: 2 },
    { page: 0, school: 1, spells: [{ id: 4 }] },
  ]),
  armies: pick([
    undefined,
    [{}],
    [{ slots: [null, { id: 1, count: 2 }] }],
    [{ slots: [null, { id: 1, count: 3 }] }],
    [{ slots: [null, { id: 2, count: 2 }] }],
  ]),
  openTownHall: pick([undefined, false, true]),
})

const changeOneField = (state, random) => {
  const changed = createState(random)
  const name = random.pick(Object.keys(state))
  return { ...state, [name]: changed[name] }
}

async function play(module, seed) {
  const random = createRandom(seed)
  const { next, pick } = random
  const clock = createClock()
  const journal = []
  const buttons = ['a', 'b', 'c'].map((name) =>
    createButton(journal, clock, name),
  )
  const restore = clock.install({})
  let click
  const feedback = module.createActionFeedback({
    addEventListener: (name, listener, capture) => {
      journal.push([name, capture])
      click = listener
    },
  })
  let state = createState(random)
  const targets = [
    ...buttons.map((button) => ({
      closest: (selector) => {
        journal.push(selector)
        return button
      },
    })),
    { closest: () => null },
    {},
  ]
  const steps = [
    () => click({ target: pick(targets) }),
    () => feedback.begin(pick(next(3) ? frequent : actions), state),
    () => feedback.begin(pick(frequent), state),
    () => feedback.observe(state),
    () => {
      state = changeOneField(state, random)
      feedback.observe(state)
    },
    () => feedback.paint(),
    () => (pick(buttons).isConnected = !!next(3)),
    () => clock.runUntil(clock.now + pick([1, 5000, 14999, 15000, 90000])),
  ]
  try {
    for (let step = 0; step < 24; step++) {
      const turn = next(steps.length + 1)
      if (turn === steps.length) feedback.clear()
      else await steps[turn]()
      if (next(2)) await Promise.resolve()
      journal.push([step, feedback.starting])
    }
    await clock.runUntil(clock.now + 100000)
    return [journal, feedback.starting, buttons.map((one) => one.disabled)]
  } finally {
    restore()
  }
}

async function tryAction(module, action) {
  const clock = createClock()
  const journal = []
  const button = createButton(journal, clock, 'only')
  const restore = clock.install({})
  try {
    const feedback = module.createActionFeedback({
      addEventListener: (name, listener) =>
        listener({ target: { closest: () => button } }),
    })
    feedback.begin(action, { mode: 'map' })
    await clock.runUntil(200000)
    return journal
  } finally {
    restore()
  }
}

export default function* actionFeedbackCases() {
  for (const action of actions)
    yield [`action ${action}`, (module) => tryAction(module, action)]
  for (let seed = 1; seed <= 3000; seed++)
    yield [`series ${seed}`, (module) => play(module, seed)]
}
