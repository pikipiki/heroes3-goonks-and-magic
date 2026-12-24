import { describe, releaseScreen, series, speak } from '../../dom-inputs.mjs'
import { createRandom } from '../../inputs.mjs'
import { playScreen, takeSteps } from '../../screen-play.mjs'

const kingdom = `<nav class="mobile-top" data-box="[0,0,90,41.5]"><button id="game-menu-toggle">Menu</button>
<div class="mobile-resources"><span data-resource="gold" aria-label="Or"><img src="gold.png"><b class="resource-quantity">500</b></span></div>
<div class="mobile-calendar" data-recruit-days="2">Day</div></nav>`
const hero = `<section class="hero-equipment-page"><header class="hero-card-head"><button data-hero-close>x</button></header><div class="hero-primary">Stats</div></section>`
const sheet = `<section class="mobile-sheet"><header class="sheet-head"><h2>Buy</h2></header></section>`
const sizes = [
  [844, 390],
  [844, 599],
  [844, 600],
  [390, 844],
  [500, 500],
]
const boxes = ['[0,0,90,40]', '[0,0,90,0]', '[0,0,90,55.2]']

function measure(app, [width, height]) {
  Object.defineProperties(app, {
    clientWidth: { configurable: true, value: width },
    clientHeight: { configurable: true, value: height },
  })
}

function createObserver(observed) {
  return class {
    constructor(action) {
      this.action = action
    }
    observe(target) {
      observed.push([target, this.action])
    }
    disconnect() {}
  }
}

function play(module, seed) {
  const random = createRandom(seed)
  const { pick } = random
  const observed = []
  const markup = `<main id="app" data-mode="map">${kingdom}${pick(['', hero, sheet])}</main>`
  return playScreen(
    markup,
    async ({ stage, journal }) => {
      const app = stage.querySelector('#app')
      const nav = app.querySelector('.mobile-top')
      const calendar = app.querySelector('.mobile-calendar')
      measure(app, pick(sizes))
      const use = () => {
        speak(random)
        journal.push(module.useKingdomChrome(app), observed.length)
        journal.push(app.getAttribute('style'), describe(stage))
      }
      const tryUse = () => {
        try {
          use()
        } catch (error) {
          journal.push(error.name, describe(stage))
        }
      }
      use()
      await takeSteps(14, random, [
        use,
        use,
        () => observed.forEach(([, action]) => action()),
        () => measure(app, pick(sizes)),
        () => measure(app, pick(sizes)),
        () => (app.dataset.mode = pick(['map', 'town', 'battle', 'hero'])),
        () => (app.dataset.mode = pick(['map', 'town'])),
        () => (nav.dataset.box = pick(boxes)),
        () => (app.dataset.sheet = pick(['', 'recruit'])),
        () => app.insertAdjacentHTML('beforeend', pick([hero, sheet])),
        () =>
          app.querySelector('.hero-equipment-page')?.toggleAttribute('hidden'),
        () => (calendar.isConnected ? calendar.remove() : nav.append(calendar)),
        () => {
          nav.remove()
          tryUse()
          app.prepend(nav)
        },
      ])
      use()
    },
    { ResizeObserver: createObserver(observed) },
  )
}

export default function* kingdomChromeCases() {
  yield* series(400, play)
  yield ['release', (module, address) => releaseScreen(new URL('..', address))]
}
