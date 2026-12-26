import {
  addMithril,
  drawApp,
  drawCommands,
  drawControls,
  drawTabs,
} from '../../control-pages.mjs'
import { describe, releaseScreen, series, speak } from '../../dom-inputs.mjs'
import { createRandom } from '../../inputs.mjs'
import { playScreen, takeSteps } from '../../screen-play.mjs'
import { createFrames, withoutFocusRing } from '../../steady-screen.mjs'

const keys = ['ArrowLeft', 'ArrowRight', 'Home', 'End', 'Enter']
const sizes = [
  [844, 390],
  [844, 390],
  [390, 844],
  [844, 600],
]
const boxes = [
  '[0,0,80,40]',
  '[0,0,20,40]',
  '[0,0,10,40]',
  '[0,80,80,40]',
  '[200,0,80,40]',
]

function pressKey(stage, random, journal) {
  const [...controls] = stage.querySelectorAll('button,input')
  if (!controls.length) return
  const event = new KeyboardEvent('keydown', {
    key: random.pick(keys),
    bubbles: true,
    cancelable: true,
  })
  random.pick(controls).dispatchEvent(event)
  journal.push(['key', event.key, event.defaultPrevented])
}

function playControls(module, seed) {
  const random = createRandom(seed)
  const markup = `<section id="page">${drawControls(random)}</section>`
  return playScreen(markup, async ({ stage, journal }) => {
    const page = stage.querySelector('#page')
    stage.addEventListener('click', ({ target }) =>
      journal.push(['click', target.outerHTML]),
    )
    stage.addEventListener('keydown', ({ key }) => journal.push(['up', key]))
    const use = () => {
      speak(random)
      journal.push(module.useScreenControls(page), describe(stage))
    }
    const press = () => pressKey(stage, random, journal)
    use()
    await takeSteps(10, random, [
      use,
      press,
      press,
      press,
      () => page.insertAdjacentHTML('beforeend', drawControls(random)),
      () => (page.innerHTML = drawControls(random)),
      () => journal.push(describe(stage)),
    ])
    use()
  })
}

function playTabs(module, seed) {
  const random = createRandom(seed)
  return playScreen(drawTabs(random), async ({ stage, journal }) => {
    const holder = stage.firstElementChild
    const selector = random.pick([undefined, 'button', '[data-school]', 'p'])
    stage.addEventListener('click', ({ target }) =>
      journal.push(['click', target.outerHTML]),
    )
    stage.addEventListener('keydown', ({ key }) => journal.push(['up', key]))
    const use = () =>
      journal.push(module.useTabs(holder, selector), describe(stage))
    const press = () => {
      pressKey(stage, random, journal)
      journal.push(describe(stage))
    }
    use()
    await takeSteps(12, random, [
      use,
      press,
      press,
      press,
      () => random.pick([...holder.children])?.toggleAttribute('disabled'),
      () =>
        random.pick([...holder.children])?.setAttribute('aria-pressed', 'true'),
    ])
  })
}

function measure(app, [width, height]) {
  Object.defineProperties(app, {
    clientWidth: { configurable: true, value: width },
    clientHeight: { configurable: true, value: height },
  })
}

function playNavigation(module, seed) {
  const random = createRandom(seed)
  const { next, pick } = random
  const frames = createFrames()
  const visit = async ({ stage, journal }) => {
    const app = stage.querySelector('#mobile-app')
    const nav = app.querySelector('.mobile-nav')
    const tools = app.querySelector('.scene-tools')
    const offer = () => stage.querySelector('[data-mithril-open]')
    const attempt = (name, ...values) => {
      try {
        journal.push([name, module[name](...values)])
      } catch (error) {
        journal.push([name, error.name])
      }
      journal.push(describe(stage))
    }
    const navigate = () => {
      speak(random)
      attempt('useNavigation', nav)
    }
    const place = () => attempt('placeMithrilAction', app)
    const refresh = () => {
      place()
      navigate()
    }
    measure(app, pick(sizes))
    refresh()
    await takeSteps(18, random, [
      navigate,
      place,
      refresh,
      refresh,
      () => measure(app, pick(sizes)),
      () => (app.dataset.mode = pick(['map', 'map', 'town', 'battle', 'hero'])),
      () => (tools.dataset.box = pick(boxes)),
      () => (tools.dataset.box = pick(boxes)),
      () => offer() || tools.insertAdjacentHTML('beforeend', addMithril),
      () => {
        const button = offer()
        if (button)
          Object.defineProperty(button, 'offsetWidth', {
            configurable: true,
            value: pick([0, 5, 69, 120]),
          })
      },
      () => {
        const button = offer()
        if (button) attempt('dismissMithrilAction', app, button)
      },
      () => app.querySelector('.ui-overflow-trigger')?.click(),
      frames.pass,
      () => nav.insertAdjacentHTML('beforeend', drawCommands(random)),
      () => (nav.innerHTML = drawCommands(random)),
      () => next(4) || tools.remove(),
      () => next(4) || app.querySelector('#mobile-overview')?.remove(),
      () => next(4) || (nav.isConnected ? nav.remove() : app.append(nav)),
    ])
    refresh()
  }
  return playScreen(
    drawApp(random),
    (screen) => withoutFocusRing(() => visit(screen)),
    frames.values,
  )
}

const sceneModes = ['map', 'town', 'battle', 'hero']
const everyCommand = [
  'spells',
  'towns',
  'endturn',
  'back',
  'heroes',
  'build',
  'move',
]
  .map((name) => `<button data-ui="${name}">${name}</button>`)
  .join('')

function playScene(module, { mode, size, offer, extra }) {
  const frames = createFrames()
  const markup = `<div id="mobile-app" data-mode="${mode}"><div class="scene-tools" data-box="[0,0,20,40]">${offer ? addMithril : ''}</div>
<div id="mobile-overview" data-box="[95,10,60,60]"></div><nav class="mobile-nav">${everyCommand}${extra}</nav></div>`
  const visit = async ({ stage, journal }) => {
    const app = stage.querySelector('#mobile-app')
    const nav = app.querySelector('.mobile-nav')
    const tools = app.querySelector('.scene-tools')
    const button = app.querySelector('[data-mithril-open]')
    const refresh = async (box) => {
      if (box) tools.dataset.box = box
      if (mode === 'map') journal.push(module.placeMithrilAction(app))
      module.useNavigation(nav)
      journal.push(describe(stage))
      await frames.pass()
    }
    measure(app, size)
    if (button)
      Object.defineProperty(button, 'offsetWidth', {
        value: 30,
        writable: true,
      })
    await refresh()
    await refresh('[0,0,96,40]')
    await refresh()
    await refresh('[0,0,58,40]')
    await refresh('[0,0,60,40]')
    await refresh('[0,0,20,40]')
    for (const command of nav.querySelectorAll('[data-ui]'))
      if (command.dataset.ui !== 'move') command.remove()
    await refresh()
    await refresh('[0,0,96,40]')
    if (button) module.dismissMithrilAction(app, button)
    await refresh()
    await refresh('[0,0,20,40]')
    app.dataset.mode = 'hero'
    await refresh()
  }
  return playScreen(
    markup,
    (screen) => withoutFocusRing(() => visit(screen)),
    frames.values,
  )
}

const nearBoxes = [
  ...[19, 20, 21, 58, 59, 60, 95, 96].map((width) => [0, 10, width, 40]),
  ...[69, 70, 71].map((top) => [0, top, 96, 40]),
  ...[9, 10, 11].map((height) => [0, 0, 96, height]),
  ...[154, 155, 156].map((left) => [left, 10, 40, 40]),
]

function playOverlap(module, { width, folded }) {
  const markup = `<div id="mobile-app" data-mode="map"><div class="scene-tools" data-box="[0,0,20,40]">${addMithril}</div>
<div id="mobile-overview" data-box="[95,10,60,60]"></div><nav class="mobile-nav"></nav></div>`
  return playScreen(markup, ({ stage, journal }) => {
    const app = stage.querySelector('#mobile-app')
    const button = app.querySelector('[data-mithril-open]')
    const tools = app.querySelector('.scene-tools')
    const nav = app.querySelector('.mobile-nav')
    const place = (box) => {
      tools.dataset.box = JSON.stringify(box)
      journal.push([box, module.placeMithrilAction(app), describe(stage)])
    }
    Object.defineProperty(button, 'offsetWidth', { value: width })
    for (const box of nearBoxes) {
      place([0, 10, 10, 40])
      if (folded) nav.append(button)
      place(box)
      place(box)
    }
  })
}

function* navigationScenes() {
  for (const mode of sceneModes)
    for (const size of [...sizes, [600, 600], [500, 599]])
      for (const offer of [true, false])
        for (const extra of [
          '',
          '<button data-ui="hero-exchange">Swap</button>',
        ])
          yield { mode, size, offer, extra }
}

function playClicks(module, seed) {
  const random = createRandom(seed)
  return playScreen('<p><button>Go</button></p>', ({ stage, journal }) => {
    const button = stage.querySelector('button')
    stage.addEventListener('click', ({ defaultPrevented }) =>
      journal.push(['stage', defaultPrevented]),
    )
    for (let step = 0; step < 12; step++) {
      const answer = random.pick([false, true, undefined, null, 0])
      const handler = random.pick([
        undefined,
        null,
        function handle(event) {
          journal.push([this === button, event.type, answer])
          return answer
        },
      ])
      if (random.next(2))
        journal.push(module.setClickHandler(button, handler) === handler)
      const event = new MouseEvent('click', { bubbles: true, cancelable: true })
      journal.push(button.dispatchEvent(event))
    }
  })
}

function playSmall(module, seed) {
  const random = createRandom(seed)
  return playScreen(drawControls(random), ({ stage, journal }) => {
    const [...nodes] = stage.querySelectorAll('span,button')
    for (const node of nodes)
      journal.push(
        module.useChoiceTile(node) === node,
        module.useQuantityStepper(node) === node,
      )
    journal.push(describe(stage))
  })
}

export default function* controlsCases() {
  yield* series(250, playControls)
  yield* series(300, playTabs)
  yield* series(400, playNavigation)
  for (const scene of navigationScenes())
    yield [JSON.stringify(scene), (module) => playScene(module, scene)]
  for (const width of [0, 30])
    for (const folded of [true, false])
      yield [
        `overlap ${width} ${folded}`,
        (module) => playOverlap(module, { width, folded }),
      ]
  yield* series(200, playClicks)
  yield* series(60, playSmall)
  yield ['release', (module, address) => releaseScreen(new URL('..', address))]
}
