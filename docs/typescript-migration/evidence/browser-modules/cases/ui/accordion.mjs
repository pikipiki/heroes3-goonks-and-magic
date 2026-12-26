import '../../dom-environment.mjs'
import { describe, onStage, releaseScreen, series } from '../../dom-inputs.mjs'
import { createRandom, sample } from '../../inputs.mjs'

const page =
  '<div data-place="one"></div><div data-place="two"><p>1</p></div><div data-host class="old"><b>2</b></div>'
const markups = [
  '<summary>Open</summary><p>One</p>',
  '<summary>More</summary><button type="button" data-go>Go</button>',
]

function play(module, seed) {
  const random = createRandom(seed)
  return onStage(page, (stage) => {
    const places = [...stage.querySelectorAll('[data-place]')]
    const known = stage.querySelector('[data-host]')
    const hosts = [undefined, null, known]
    const journal = []
    for (let step = 0; step < 4; step++) {
      const settings = sample(
        {
          className: [undefined, '', 'tree', 'a "b" <c>'],
          markup: markups,
          open: [undefined, null, true, false, 0, 1],
        },
        random,
      )
      const accordion = module.createAccordion({
        ...settings,
        parent: random.pick(places),
        existingHost: random.pick(hosts),
      })
      const host = accordion?.parentElement
      if (host) hosts.push(host)
      journal.push(
        host === known,
        host?.parentElement?.dataset.place,
        accordion?.tagName,
        describe(stage),
      )
    }
    return journal
  })
}

export default function* accordionCases() {
  yield ['no settings', (module) => module.createAccordion()]
  yield [
    'no markup',
    (module) => module.createAccordion({ parent: document.body })?.outerHTML,
  ]
  yield* series(200, play)
  yield ['release', (module, address) => releaseScreen(new URL('..', address))]
}
