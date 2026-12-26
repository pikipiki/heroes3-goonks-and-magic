import '../../dom-environment.mjs'
import {
  describe,
  onStage,
  releaseScreen,
  series,
  speak,
} from '../../dom-inputs.mjs'
import { createRandom, sample } from '../../inputs.mjs'

const page = '<div class="mobile-play"><canvas></canvas></div>'
const labels = [
  undefined,
  null,
  '',
  '   ',
  '{Magic Arrow}',
  ' Bless ',
  '<b>"&\'</b>',
  7,
]

function play(module, seed) {
  const random = createRandom(seed)
  return onStage(page, (stage) => {
    const banner = module.createBattleLastSpell(stage)
    const journal = [Object.keys(banner)]
    for (let step = 0; step < 14; step++) {
      speak(random)
      const state = {
        mode: random.pick(['battle', 'battle', 'battle', 'map', 'spellbook']),
        battleCamera: random.next(6)
          ? sample(
              {
                kind: ['spell', 'spell', 'spell', 'move', undefined],
                sequence: [undefined, null, 0, 1, 2, 3],
                label: labels,
              },
              random,
            )
          : random.pick([undefined, null]),
      }
      const options = random.pick([
        undefined,
        undefined,
        {},
        { inBattle: true },
        { inBattle: false },
      ])
      const before = stage.querySelector('.ui-battle-last-spell')
      journal.push(banner.update(state, options))
      const after = stage.querySelector('.ui-battle-last-spell')
      journal.push(before === after, before?.isConnected, describe(stage))
    }
    banner.update({ mode: 'map' })
    journal.push(describe(stage))
    return journal
  })
}

export default function* battleLastSpellCases() {
  yield [
    'no state',
    (module) =>
      module.createBattleLastSpell(document.createElement('div')).update(),
  ]
  yield* series(200, play)
  yield ['release', (module, address) => releaseScreen(new URL('..', address))]
}
