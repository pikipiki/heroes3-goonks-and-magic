import { describe, drawnBy, onStage, send, series } from '../dom-inputs.mjs'
import { createRandom, sample } from '../inputs.mjs'
import { stubGlobals } from '../virtual-clock.mjs'

function createReport(random) {
  const { next, pick } = random
  const loss = () => ({
    id: next(140),
    key: pick(['core:pikeman', undefined]),
    name: pick(['Pikeman', '{Angel} & <b>', undefined]),
    count: next(90),
  })
  const side = () =>
    sample(
      {
        name: ['Hero {A}', '<b>', null],
        winner: [true, false],
        portrait: [[10, 20, 58, 64], [0, 0, 1, 1], null, [], [1, 2, 3]],
        losses: [[], null, [loss()], [loss(), loss()]],
      },
      random,
    )
  return {
    won: pick([true, false, undefined]),
    description: pick(['You {won}', '', undefined]),
    sides: pick([undefined, [], [side()], [side(), side()]]),
  }
}

function play(module, seed) {
  const random = createRandom(seed)
  const { next, pick } = random
  const journal = []
  let now = 0
  const restore = stubGlobals({ performance: { now: () => now } })
  const source = { name: 'scene', width: pick([800, 1280]), height: 720 }
  try {
    return drawnBy(() =>
      onStage('', (stage) => {
        const view = module.createBattleResult({
          root: stage,
          command: (...order) => journal.push(order),
        })
        let state = { mode: 'map' }
        const steps = [
          () => {
            state = {
              mode: pick(['dialog', 'dialog', 'dialog', 'map']),
              dialogKind: pick(['battle-result', 'battle-result', 'info']),
              battleResult: pick([createReport(random), null, undefined]),
            }
            view.update(state)
          },
          () => {
            state = {
              mode: 'dialog',
              dialogKind: 'battle-result',
              battleResult: createReport(random),
            }
            view.update(state)
          },
          () => view.update(state),
          () => (now += pick([1, 79, 80, 200])),
          () => journal.push(view.paint(source)),
          () => journal.push(view.paint(source)),
          () => {
            const [...targets] = document.querySelectorAll('button,h2,button *')
            if (targets.length) send(pick(targets), 'click')
          },
        ]
        for (let step = 0; step < 14; step++) {
          steps[next(steps.length)]()
          journal.push(describe(document.body))
        }
        view.update({ mode: 'map' })
        return [journal, describe(document.body)]
      }),
    )
  } finally {
    restore()
  }
}

export default () => series(400, play)
