import {
  describe,
  releaseScreen,
  send,
  series,
  speak,
} from '../../dom-inputs.mjs'
import { createRandom } from '../../inputs.mjs'
import { playScreen, takeSteps } from '../../screen-play.mjs'

const exits = [
  '<button class="ui-header-close-control" tabindex="0">x</button>',
  '<button class="ui-header-close-control">x</button>',
  '<button data-ui-header-close tabindex="3" disabled>y</button>',
  '<button data-hero-close>z</button>',
  '',
]
const headers = (exit) => [
  `<header class="ui-rail-header">${exit}</header>`,
  `<header class="hero-card-head">${exit}</header>`,
  `<header class="ui-rail-header" data-box="[0,0,90,0]">${exit}</header>`,
]
const pages = (header) => [
  `<div class="MuiDialog-root"><div class="MuiDialog-paper">${header}<p>Text</p></div></div>`,
  `<div class="MuiDialog-root"><div class="MuiDialog-paper">${header}</div></div>`,
  `<div class="MuiDialog-root" aria-hidden="true"><div class="MuiDialog-paper">${header}</div></div>`,
  `<section>${header}</section>`,
  `<section hidden>${header}</section>`,
]
const coin = (amount) =>
  `<span data-resource="gold" aria-label="Or : ${amount}"><img src="gold.png"><b class="resource-quantity">${amount}</b></span>`
const kingdom = `<nav class="mobile-top"><button id="game-menu-toggle">Menu</button>
<div class="mobile-resources">${coin(500)}</div>
<div class="mobile-calendar" data-recruit-days="2"></div></nav>`
const sizes = [
  [844, 390],
  [844, 390],
  [844, 390],
  [390, 844],
  [600, 600],
]

const drawPage = ({ pick }) => pick(pages(pick(headers(pick(exits)))))

function measure(app, [width, height]) {
  Object.defineProperties(app, {
    clientWidth: { configurable: true, value: width },
    clientHeight: { configurable: true, value: height },
  })
}

function createChanges({ app, random }) {
  const { next, pick } = random
  const find = (selector) => app.querySelector(selector)
  const nav = find('.mobile-top')
  const resources = find('.mobile-resources')
  const exit = () => find('header button')
  return [
    () => measure(app, pick(sizes)),
    () => measure(app, pick(sizes)),
    () => (app.dataset.mode = pick(['town', 'town', 'hero', 'map', 'battle'])),
    () => (app.dataset.sheet = pick(['', '', 'recruit'])),
    () => app.insertAdjacentHTML('beforeend', drawPage(random)),
    () => app.insertAdjacentHTML('beforeend', drawPage(random)),
    () => app.lastElementChild === nav || app.lastElementChild?.remove(),
    () => exit()?.toggleAttribute('disabled'),
    () => exit()?.remove(),
    () => find('header')?.insertAdjacentHTML('beforeend', pick(exits)),
    () => (nav.isConnected ? nav.remove() : app.prepend(nav)),
    () => app.prepend(nav),
    () => (nav.dataset.box = pick(['[0,0,90,40]', '[0,0,90,0]'])),
    () => (resources.innerHTML = coin(next(900))),
    () => resources.firstElementChild?.setAttribute('aria-label', 'Or'),
    () => (resources.isConnected ? resources.remove() : nav.append(resources)),
    () => {
      const { dataset } = nav.querySelector('.mobile-calendar')
      dataset.recruitDays = pick(['0', '1', '3', 'none'])
    },
    () => {
      const bar = find('.ui-modal-rail-chrome')
      bar?.after(bar.cloneNode(true))
    },
    () => find('.ui-modal-rail-chrome')?.remove(),
    () => find('.ui-modal-rail-chrome .ui-purchase-resources')?.remove(),
    () => {
      const close = find('[data-ui-rail-close]')
      if (close) app.append(close)
    },
  ]
}

function play(module, seed) {
  const random = createRandom(seed)
  return playScreen(
    `<main id="app" data-mode="town">${kingdom}${drawPage(random)}</main>`,
    async ({ stage, journal }) => {
      const app = stage.querySelector('#app')
      measure(app, random.pick(sizes))
      const pressed = new Set()
      app.addEventListener('click', ({ target }) =>
        journal.push(['click', target.id, target.textContent, target.disabled]),
      )
      const use = () => {
        speak(random)
        journal.push(module.useRailChrome(app))
      }
      const look = () => {
        for (const control of app.querySelectorAll(
          '[data-ui-rail-close],[data-ui-modal-menu]',
        ))
          pressed.add(control)
        journal.push(describe(stage))
      }
      const press = () => {
        const controls = [...pressed]
        if (controls.length) send(random.pick(controls), 'click')
      }
      const changes = createChanges({ app, random })
      const change = () => random.pick(changes)()
      const changeThenUse = () => {
        change()
        use()
      }
      use()
      look()
      await takeSteps(26, random, [
        change,
        ...Array(6).fill(changeThenUse),
        use,
        press,
        press,
        look,
        look,
        look,
      ])
      look()
    },
  )
}

export default function* railChromeCases() {
  yield* series(900, play)
  yield ['release', (module, address) => releaseScreen(new URL('..', address))]
}
