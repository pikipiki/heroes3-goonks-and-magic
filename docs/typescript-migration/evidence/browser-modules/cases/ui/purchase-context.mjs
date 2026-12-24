import { describe, releaseScreen, series, speak } from '../../dom-inputs.mjs'
import { createRandom } from '../../inputs.mjs'
import { playScreen, takeSteps } from '../../screen-play.mjs'

const landscape = { width: 844, height: 390 }
const sizes = [
  landscape,
  landscape,
  landscape,
  { width: 390, height: 844 },
  { width: 500, height: 500 },
]
const titles = [
  '<h2>Hall</h2>',
  '<h2> Hall </h2>',
  `<h2>${'W'.repeat(35)}</h2>`,
  `<h2>${'W'.repeat(36)}</h2>`,
  '<div class="ui-heading"><h2>Up</h2></div>',
  '<div class="ui-heading"><h2>Up</h2><p> </p></div>',
  '<div class="ui-heading"><h2>Up</h2><p>Sub</p></div>',
  '<p>No title</p>',
  '',
]
const widths = [239, 240, 240, 300, 600]
const modes = ['town', 'town', 'hero', 'map', 'battle', 'menu', 'lobby']
const pictures = [
  '',
  '<img src="gold.png">',
  '<img src="gold.png" hidden>',
  '<img src="go%22ld.png?a&b">',
]
const quantities = [
  '',
  '<b class="resource-quantity">500</b>',
  '<b class="resource-quantity"></b>',
  '<b class="resource-quantity">1 &lt; 2</b>',
]
const coinKeys = ['data-resource="gold"', 'data-resource="a&amp;b"', '']
const coinNames = ['aria-label="Or"', 'aria-label="&quot;Or&quot;"', '']
const headStates = [
  '',
  '',
  '',
  'data-box="[0,0,90,0]"',
  'style="visibility:hidden"',
]

const coin = ({ pick }) =>
  `<span ${pick(coinKeys)} ${pick(coinNames)}>${pick(pictures)}${pick(quantities)}</span>`
const coins = (random) =>
  Array.from({ length: random.next(4) }, () => coin(random)).join('')
const calendars = (days) => [
  '',
  '',
  `<p data-ui-header-calendar data-days="${days}"></p>`,
  `<p data-ui-header-calendar data-days="${days}" data-compact-title></p>`,
  '<p data-ui-header-calendar></p>',
]
const head = ({ pick }, name) =>
  `<header class="${name}" data-width="${pick(widths)}" ${pick(headStates)}>${pick(titles)}</header>${pick(calendars(pick([-1, 0, 1, 6, 1.5])))}`

function drawPanel(random) {
  const { pick } = random
  const panel = pick([
    `<section class="mobile-sheet">${head(random, 'sheet-head')}</section>`,
    `<section class="mobile-sheet">${head(random, 'sheet-head')}</section>`,
    `<section class="progression-page">${head(random, '')}</section>`,
    `<section class="progression-page troop-equipment-page">${head(random, '')}</section>`,
    `<section class="progression-page">${head(random, '')}<i class="troop-action-unit"></i></section>`,
  ])
  return pick([
    panel,
    panel,
    panel,
    `<div hidden>${panel}</div>`,
    `<div inert>${panel}</div>`,
    `<div aria-hidden="true">${panel}</div>`,
    `<div aria-hidden="true"><div class="MuiDialog-root">${panel}</div></div>`,
    `<div class="MuiDialog-root" aria-hidden="true">${panel}</div>`,
    `<div class="MuiDialog-root"><div aria-hidden="true">${panel}</div></div>`,
  ])
}

const kingdom = (random) =>
  `<nav class="mobile-top"><div class="mobile-resources">${coins(random)}</div><div class="mobile-calendar" data-recruit-days="4">Day</div></nav>`

function measureElements(app, view) {
  const { prototype } = Element
  const kept = ['clientWidth', 'clientHeight'].map((name) => [
    name,
    Object.getOwnPropertyDescriptor(prototype, name),
  ])
  Object.defineProperties(prototype, {
    clientWidth: {
      configurable: true,
      get() {
        return this === app ? view.size.width : Number(this.dataset.width ?? 0)
      },
    },
    clientHeight: {
      configurable: true,
      get() {
        return this === app ? view.size.height : 40
      },
    },
  })
  return () => {
    for (const [name, descriptor] of kept)
      Object.defineProperty(prototype, name, descriptor)
  }
}

function createKingdomChanges({ app, view, random }) {
  const { next, pick } = random
  const nav = app.querySelector('.mobile-top')
  const resources = nav.querySelector('.mobile-resources')
  const calendar = nav.querySelector('.mobile-calendar')
  return [
    () => (view.size = pick(sizes)),
    () => (view.size = landscape),
    () => (app.dataset.mode = pick(modes)),
    () => app.removeAttribute('data-mode'),
    () => (app.dataset.sheet = pick(['', 'recruit'])),
    () => (calendar.dataset.recruitDays = pick(['0', '3', '7', 'none'])),
    () => (calendar.isConnected ? calendar.remove() : nav.append(calendar)),
    () => (resources.innerHTML = coins(random)),
    () => (resources.innerHTML = coin(random)),
    () => resources.firstElementChild?.setAttribute('aria-label', 'New'),
    () => resources.toggleAttribute('hidden', next(3) === 0),
    () => (resources.isConnected ? resources.remove() : nav.append(resources)),
    () => (nav.isConnected ? nav.remove() : app.prepend(nav)),
    () => app.prepend(nav),
  ]
}

function createPanelChanges({ app, random }) {
  const { pick } = random
  const panels = () => [...app.querySelectorAll('section')]
  const header = () =>
    pick([...app.querySelectorAll('header')]) ?? document.createElement('p')
  const add = () => app.insertAdjacentHTML('beforeend', drawPanel(random))
  return [
    ...[add, add, add],
    () => pick(panels())?.remove(),
    () => pick(panels())?.toggleAttribute('hidden'),
    () => header().replaceChildren(),
    () => (header().dataset.width = pick(widths)),
    () => header().querySelector('.ui-purchase-resources')?.remove(),
    () => header().querySelector('.ui-purchase-resources')?.replaceChildren(),
    () => header().querySelector('.ui-header-calendar')?.remove(),
  ]
}

function play(module, seed) {
  const random = createRandom(seed)
  const view = { size: random.pick(sizes) }
  const markup = `<main id="app" data-mode="town">${kingdom(random)}${drawPanel(random)}</main>`
  return playScreen(markup, async ({ stage, journal }) => {
    const app = stage.querySelector('#app')
    const restore = measureElements(app, view)
    const look = () => journal.push(describe(stage))
    const use = () => {
      speak(random)
      journal.push(module.usePurchaseContext(app))
    }
    const changes = [
      ...createKingdomChanges({ app, view, random }),
      ...createPanelChanges({ app, random }),
    ]
    const change = () => {
      random.pick(changes)()
      if (random.next(4)) use()
    }
    try {
      use()
      look()
      await takeSteps(24, random, [change, change, change, use, look])
      look()
    } finally {
      restore()
    }
  })
}

const dayCounts = [NaN, 0, -1, 1, 2, 2, 2, 7, 1.5, '3', undefined]

function playCalendar(module, seed) {
  const random = createRandom(seed)
  const { next, pick } = random
  speak(random)
  return playScreen(
    `<header></header><footer></footer><p>${coins(random)}</p>`,
    async ({ stage, journal }) => {
      const [header, footer, source] = stage.children
      const host = document.createElement('div')
      let calendar = pick([null, undefined])
      await takeSteps(14, random, [
        () => speak(random),
        () => host.replaceChildren(),
        () => (source.innerHTML = coins(random)),
        () => {
          module.renderAvailableResources(host, source)
          journal.push(describe(host))
        },
        () => {
          const parent = pick([header, header, footer])
          const days = pick(dayCounts)
          const shown = module.renderRecruitCalendar(parent, calendar, days)
          journal.push(shown === calendar, shown === null, describe(stage))
          calendar = shown
        },
        () => {
          if (next(3)) return
          journal.push(module.disposeRecruitCalendar(calendar))
          calendar = null
        },
      ])
      journal.push(describe(stage))
    },
  )
}

export default function* purchaseContextCases() {
  yield* series(600, play)
  for (const [label, action] of series(200, playCalendar))
    yield [`strip ${label}`, action]
  yield ['release', (module, address) => releaseScreen(new URL('..', address))]
}
