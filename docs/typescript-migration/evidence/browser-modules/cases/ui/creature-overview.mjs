import '../../dom-environment.mjs'
import { describe, onStage, series } from '../../dom-inputs.mjs'
import { createRandom } from '../../inputs.mjs'
import { stubGlobals } from '../../virtual-clock.mjs'

const parts = {
  '.creature-view-head':
    '<header class="creature-view-head"><h2>A</h2></header>',
  '.creature-narrative':
    '<div class="creature-narrative"><p class="creature-description">B</p><p>C</p></div>',
  '.featured-price': '<div class="featured-price">D</div>',
  '.creature-upgrades': '<section class="creature-upgrades">E</section>',
  '.creature-description': '<p class="creature-description">F</p>',
  '[data-creature-tab-content]':
    '<div data-creature-tab-content><p class="creature-description">G</p></div>',
}
const pages = [
  '<div id="mobile-app"><section></section></div>',
  '<div id="mobile-app"><section></section></div>',
  '<section></section>',
]

function measured(root, { pick }) {
  const [clientWidth, clientHeight] = pick([
    [390, 844],
    [844, 390],
    [500, 500],
  ])
  for (const [name, value] of Object.entries({ clientWidth, clientHeight }))
    Object.defineProperty(root, name, { configurable: true, value })
}

function play(module, seed) {
  const random = createRandom(seed)
  const { next, pick } = random
  const journal = []
  const reports = []
  const restore = stubGlobals({
    ResizeObserver: class {
      constructor(report) {
        reports.push(report)
      }
      observe(element) {
        journal.push(['observe', element.id])
      }
    },
  })
  try {
    return onStage(pick(pages), (stage) => {
      const panel = stage.querySelector('section')
      const root = stage.querySelector('#mobile-app')
      const addPart = () => {
        const markup = parts[pick(Object.keys(parts))]
        const place = pick([
          panel,
          panel,
          panel.querySelector('.creature-narrative') ?? panel,
        ])
        place.insertAdjacentHTML(pick(['beforeend', 'afterbegin']), markup)
      }
      const changes = [
        addPart,
        addPart,
        () => panel.querySelector(pick(Object.keys(parts)))?.remove(),
        () => root && measured(root, random),
        () => root && measured(root, random),
        () => reports.at(-1)?.(),
        () => next(4) || panel.remove(),
      ]
      for (let count = next(5); count > 0; count--) addPart()
      if (root) measured(root, random)
      for (let step = 0; step < 20; step++) {
        pick(changes)()
        if (next(4))
          module.useCreatureOverview(panel, {
            mode: pick(['creature', 'creature', 'recruit', 'fort', undefined]),
          })
        journal.push(describe(stage), panel.outerHTML)
      }
      return journal
    })
  } finally {
    restore()
  }
}

export default function* creatureOverviewCases() {
  yield* series(400, play)
}
