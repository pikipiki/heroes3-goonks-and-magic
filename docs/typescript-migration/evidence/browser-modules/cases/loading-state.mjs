import { describe, onStage, series, speak } from '../dom-inputs.mjs'
import { createRandom, sample } from '../inputs.mjs'

const fields = {
  mode: [
    'menu',
    'menu',
    'menu',
    'lobby',
    'loading',
    'campaign-loading',
    'dialog',
    'map',
    'town',
    'battle',
    null,
  ],
  sessionState: [0, 1, 2, 3, 3, 3, 4, 5, 6, 7, null],
  windowToken: [7, 7, 8, 9, 0, null],
  dialogKind: ['', '', 'high-score', null],
  dialogPresentation: [null, {}, ''],
}

function play(module, seed) {
  const random = createRandom(seed)
  speak(random)
  return onStage('<p>Scene</p>', (stage) => {
    const loading = module.createLoadingState(stage)
    const journal = []
    let message
    for (let step = 0; step < 14; step++) {
      if (!random.next(4)) speak(random)
      const state = sample(fields, random)
      const options = random.pick([
        [],
        [{}],
        [{ starting: true }],
        [{ starting: false }],
      ])
      journal.push(loading.update(state, ...options), describe(stage))
      const shown = stage.querySelector('[role=status]')?.firstChild
      journal.push(shown === message)
      message = shown
    }
    return journal
  })
}

export default () => series(1500, play)
