import { createRandom, playSteps } from '../inputs.mjs'
import { drawPhase } from '../battle-inputs.mjs'

function drawStep(random) {
  return {
    name: random.pick(['request', 'update', 'update', 'update']),
    state: {
      ...drawPhase(random),
      ...(random.next(3) ? { mode: 'battle' } : {}),
    },
    enabled: random.pick([true, true, false, undefined, 1, 0]),
    elapsed: random.pick([0, 1, 100, 199, 200, 499, 500, 2000, 7999, 8000]),
  }
}

function playAutocombat(module, steps, options) {
  let now = 5000
  const events = []
  const record =
    (name) =>
    (...values) =>
      events.push([name, ...values])
  const clock = { configurable: true, value: () => now }
  if (options.bare) Object.defineProperty(Date, 'now', clock)
  const controller = module.createBattleAutocombat({
    command: record('command'),
    ...(options.silent
      ? {}
      : { onChange: record('change'), onError: record('error') }),
    ...(options.bare ? {} : { clock: () => now }),
    ...(options.quick ? { retry: 200, timeout: 2000 } : {}),
  })
  const moment = (action) => (step) => {
    now += step.elapsed
    return [action(step), { ...controller.pending }, events.length]
  }
  const log = playSteps(steps, {
    request: moment(({ state, enabled }) => controller.request(state, enabled)),
    update: moment(({ state }) => controller.update(state)),
  })
  return [log, events]
}

export default function* battleAutocombatCases() {
  const random = createRandom(34)
  const { now } = Date
  for (let index = 0; index < 20000; index++) {
    const steps = Array.from({ length: 14 }, () => drawStep(random))
    const options = {
      quick: random.next(3) === 0,
      silent: random.next(8) === 0,
      bare: random.next(8) === 0,
    }
    yield [
      `sequence ${index}`,
      (module) => {
        try {
          return playAutocombat(module, steps, options)
        } finally {
          Date.now = now
        }
      },
    ]
  }
}
