import { createRandom, playSteps } from '../inputs.mjs'
import { drawPhase } from '../battle-inputs.mjs'
import { drawNear, drawScene, recordedBattles } from '../scene-inputs.mjs'

const actions = [undefined, null, 12, 13, 38, 44, 44, 38]
const targeting = {
  mode: 'battle',
  round: 1,
  spellTargeting: true,
  autoCombat: false,
  tacticsMode: false,
  activeStack: 1,
}
const released = {
  mode: 'battle',
  round: 1,
  spellTargeting: false,
  canAct: true,
  manualControl: true,
  autoCombat: false,
  tacticsMode: false,
  canAutoCombat: true,
  canRetreat: true,
  activeStack: 1,
}

function drawStep(random) {
  const base = random.pick([{}, targeting, released, released])
  const state = { activeStack: random.pick([1, 1, 2, undefined]) }
  const changes = random.next(3) ? {} : drawPhase(random)
  return {
    name: random.pick(['request', 'update', 'update', 'update']),
    state: { ...base, ...(random.next(2) ? state : {}), ...changes },
    values: random.pick([
      [],
      [random.pick(actions), random.pick([0, 1, undefined])],
    ]),
    elapsed: random.pick([0, 1, 100, 2000, 4999, 5000, 5001]),
  }
}

function playRecovery(module, steps, options) {
  let now = 9000
  const events = []
  const record =
    (name) =>
    (...values) =>
      events.push([name, ...values])
  if (options.bare) Date.now = () => now
  const recovery = module.createSpellTargetingRecovery({
    command: record('command'),
    ...(options.silent
      ? {}
      : { onChange: record('change'), onError: record('error') }),
    ...(options.bare ? {} : { clock: () => now }),
  })
  const moment = (action) => (step) => {
    now += step.elapsed
    return [action(step), { ...recovery.pending }, events.length]
  }
  const log = playSteps(steps, {
    request: moment(({ state, values }) => recovery.request(state, ...values)),
    update: moment(({ state }) => recovery.update(state)),
  })
  return [log, events]
}

export default function* spellTargetingCases() {
  const random = createRandom(42)
  const { now } = Date
  for (let index = 0; index < 20000; index++) {
    const state = random.next(9)
      ? drawScene(random)
      : random.pick(recordedBattles)
    const point = random.pick([
      undefined,
      null,
      ...Array(9).fill(drawNear(random)),
    ])
    yield [
      `cell ${index}`,
      (module) => {
        const cell = module.spellTargetCell(state, point)
        return [
          module.canCancelSpell(state),
          cell,
          state.battleCells?.indexOf(cell),
        ]
      },
    ]
  }
  for (let index = 0; index < 20000; index++) {
    const steps = [
      { ...drawStep(random), name: 'request', state: targeting },
      ...Array.from({ length: 10 }, () => drawStep(random)),
    ]
    const options = {
      silent: random.next(8) === 0,
      bare: random.next(8) === 0,
    }
    yield [
      `sequence ${index}`,
      (module) => {
        try {
          return playRecovery(module, steps, options)
        } finally {
          Date.now = now
        }
      },
    ]
  }
}
