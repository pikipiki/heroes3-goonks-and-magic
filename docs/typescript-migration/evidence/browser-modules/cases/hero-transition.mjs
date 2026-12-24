import { createRandom, oddValues, playSteps, sample } from '../inputs.mjs'

const modes =
  'map battle hero spellbook fort recruit creature town campaign-scenario market hero-exchange dialog menu lobby'.split(
    ' ',
  )
const flags = [true, false, undefined]

function* openingCommands() {
  for (let action = -1; action < 130; action++)
    for (const value of [undefined, 0, 1, 17, null])
      yield [
        `command ${action} ${value}`,
        (module) => module.opensMobileWindow(action, value),
      ]
}

function* previewStates(random) {
  const identifiers = [1, 2, 3, 'k1', null, undefined]
  const unitFields = {
    id: [1, 2, 3],
    previewKey: identifiers,
    previewAtlas: [true, true, false, 1, ''],
  }
  const rects = [undefined, null, new Map([['k1', 1]]), new Set([1, 3])]
  for (let index = 0; index < 20000; index++) {
    const state = {
      mode: random.pick(['creature', 'recruit', 'fort', 'fort', 'map']),
      previewUnits: random.next(9)
        ? Array.from({ length: random.next(5) }, () =>
            sample(unitFields, random),
          )
        : random.pick([undefined, null]),
      fortSelectedId: random.pick([1, 2, 3, ...oddValues]),
    }
    const uploaded = random.pick(rects)
    yield [
      `previews ${JSON.stringify(state)}`,
      (module) => module.creaturePreviewsReady(state, uploaded),
    ]
  }
}

function drawStep(random) {
  return {
    name: random.pick(['begin', 'receive', 'receive', 'frame', 'frame']),
    elapsed: random.pick([0, 0, 1, 100, 199, 349, 350, 1999, 2000]),
    current: random.pick([...modes.slice(0, 3), undefined]),
    next: {
      mode: random.pick(random.next(3) ? modes.slice(0, 3) : modes),
      openTownHall: random.pick([undefined, undefined, undefined, true]),
      loaded: random.pick(flags),
    },
  }
}

function playTransition(module, steps, options) {
  let now = 1000
  const applied = []
  const clock = { configurable: true, value: () => now }
  if (options.bare) Object.defineProperty(performance, 'now', clock)
  const transition = module.createHeroTransition(
    (state) => applied.push(state),
    options.bare
      ? undefined
      : {
          now: () => now,
          ...(options.quick ? { timeout: 200 } : {}),
          ...(options.checked ? { ready: ({ loaded }) => !!loaded } : {}),
        },
  )
  const moment = (action) => (step) => {
    now += step.elapsed
    return [action(step), transition.pending, applied.length]
  }
  const log = playSteps(steps, {
    begin: moment(({ current }) => transition.begin(current)),
    receive: moment(({ next, current }) => transition.receive(next, current)),
    frame: moment(() => transition.frame()),
  })
  if (options.bare) delete performance.now
  return [log, applied]
}

export default function* heroTransitionCases() {
  const random = createRandom(13)
  yield* openingCommands()
  yield* previewStates(random)
  for (let index = 0; index < 20000; index++) {
    const steps = Array.from({ length: 18 }, () => drawStep(random))
    const options = {
      quick: random.next(3) === 0,
      checked: random.next(3) > 0,
      bare: random.next(12) === 0,
    }
    yield [
      `sequence ${index}`,
      (module) => playTransition(module, steps, options),
    ]
  }
}
