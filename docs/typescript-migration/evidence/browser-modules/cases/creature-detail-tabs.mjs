import { describe, onStage, send, series } from '../dom-inputs.mjs'
import { createRandom, oddValues } from '../inputs.mjs'

const languages = ['fr', 'en', 'de', undefined]
const tabs = ['description', 'statistics']

function play(module, seed) {
  const { next, pick } = createRandom(seed)
  const selection = { tab: pick([...tabs, 'other']) }
  const markup = module.creatureDetailTabsMarkup(selection.tab, pick(languages))
  return onStage(`${markup}<p>Outside</p>`, (stage) => {
    const journal = []
    const content = {
      description: `<p>Description ${seed}</p>`,
      statistics: () => `<button>Rank ${seed}</button>`,
      mountStatistics: (panel) => {
        journal.push(['mount', panel.id])
        return () => journal.push('dispose')
      },
    }
    const dispose = module.mountCreatureDetailTabs(stage, selection, content)
    journal.push(describe(stage))
    for (let step = 0; step < 6; step++) {
      const panel = stage.querySelector('#creature-tab-panel')
      stage.scrollTop = 40
      panel.scrollTop = 30
      send(pick([...stage.querySelectorAll('*')]), 'click')
      if (!next(6)) dispose()
      journal.push(selection.tab, stage.scrollTop, panel.scrollTop)
      journal.push(describe(stage))
    }
    dispose()
    return [journal, describe(stage)]
  })
}

export default function* creatureDetailTabsCases() {
  for (const language of languages)
    for (const selected of [...tabs, ...oddValues])
      yield [
        `markup ${String(selected)} ${language}`,
        (module) => module.creatureDetailTabsMarkup(selected, language),
      ]
  yield [
    'missing panel',
    (module) =>
      onStage('', (stage) => {
        try {
          module.mountCreatureDetailTabs(stage, { tab: 'description' }, {})
        } catch (error) {
          return error.name
        }
      }),
  ]
  yield* series(300, play)
}
