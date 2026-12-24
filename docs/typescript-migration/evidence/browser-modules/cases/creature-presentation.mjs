import {
  changeView,
  createCreature,
  createView,
} from '../creature-view-inputs.mjs'
import { scenes } from '../creature-view-scenes.mjs'
import { describe, releaseScreen, send, series, speak } from '../dom-inputs.mjs'
import { createRandom } from '../inputs.mjs'
import {
  playScreen,
  pressSomething,
  QuietImage,
  settleScreen,
} from '../screen-play.mjs'
import { createFrames, withoutFocusRing } from '../steady-screen.mjs'
import { stubGlobals } from '../virtual-clock.mjs'

const page =
  '<div id="mobile-app"><div class="mobile-play"></div><div class="mobile-recruit-amount"><input type="number"></div><nav class="mobile-nav"><button>Recruit</button></nav></div>'
const boxes = [
  [10, 20, 100, 80],
  [0, 590, 33.4, 47],
  [0, 700, 50, 50],
  [0, -90, 50, 50],
  [90, 10, 0.2, 40],
  [300, 20, 60, 60],
  [0, 10, 40, 0.1],
]

class LoadedImage extends QuietImage {
  complete = true
  naturalWidth = 10
}

const everyday = { view: createView, change: changeView, steps: () => [] }

const createGlobals = ({ next, pick }, frames) => ({
  ...frames.values,
  Image: LoadedImage,
  matchMedia: () => ({
    matches: next(4) === 0,
    addEventListener() {},
    removeEventListener() {},
  }),
  devicePixelRatio: pick([0, 1, 2, 4]),
  goonkPortraitVersion: pick([undefined, 1]),
  goonkPortraitAtlas: pick([undefined, { name: 'portraits' }]),
  goonkPortraitIds: pick([
    undefined,
    new Map([
      [1, 0],
      [2, 9],
      [11, 17],
    ]),
  ]),
  goonkCreaturePreviewAtlas: { name: 'previews' },
  goonkCreaturePreviewVersion: pick([undefined, 1]),
  goonkCreaturePreviewRects: pick([
    undefined,
    new Map([
      ['one', { x: 1, y: 2, w: 30, h: 40 }],
      [1, { x: 5, y: 6, w: 7, h: 8 }],
      [2, { x: 9, y: 6, w: 70, h: 8 }],
    ]),
  ]),
  goonkAssetURLs: pick([undefined, []]),
})

const canvasState = (canvas) => [
  canvas.width,
  canvas.height,
  canvas._previewVersion,
  canvas._hallPaint?.slice(1).map((value) => value?.name ?? value),
]

function createEngine(random, journal, { view, change }) {
  const engine = {
    state: view(random),
    view: null,
    update(state) {
      engine.state = state
      try {
        engine.view.update(state)
      } catch (error) {
        journal.push(['refused', error.name])
      }
    },
    command(...request) {
      journal.push(['command', ...request])
      if (!random.next(6)) engine.update(change(random, engine.state))
    },
  }
  return engine
}

function createSteps(random, { stage, engine, journal, scene }) {
  const { next, pick } = random
  const all = (selector) => [...stage.querySelectorAll(selector)]
  const press = (selector) => {
    const button = pick(all(selector))
    if (!button) return
    if (next(2)) button.focus()
    else pick(all('input,button'))?.focus()
    button.click()
  }
  const paint = () => {
    for (const canvas of all('canvas,.hall-families'))
      if (!next(3)) canvas.dataset.box = JSON.stringify(pick(boxes))
    const source = { name: 'screen', width: 1600, height: 900 }
    try {
      journal.push(['paint', engine.view.paint(source)])
    } catch (error) {
      journal.push(['paint refused', error.name])
    }
  }
  const repeat = () => engine.update(structuredClone(engine.state))
  const change = () => engine.update(scene.change(random, engine.state))
  const special = scene.steps({ random, stage, all, press, paint })
  if (scene !== everyday)
    return [repeat, change, change, paint, ...special, ...special]
  return [
    repeat,
    ...Array(4).fill(change),
    () => engine.update(createView(random)),
    () => {
      speak(random)
      repeat()
    },
    ...Array(4).fill(paint),
    () => {
      paint()
      paint()
    },
    () => {
      window.goonkPortraitVersion = pick([undefined, 1, 2])
      window.goonkCreaturePreviewVersion = pick([1, 2])
      paint()
    },
    () => {
      const hidden = stubHidden()
      paint()
      hidden.release()
    },
    () => send(window, 'resize'),
    () =>
      pick(all('.creature-presentation *'))?.dispatchEvent(new Event('scroll')),
    () => engine.view.focusHallUnit(pick([1, 2, 11, 999])),
    () => press('[data-variant]'),
    () => press('[data-upgrade]'),
    () => press('[data-creature-tab]'),
    () => press('[data-creature-tab]'),
    () => press('[data-creature-advice]'),
    () => press('[data-presentation-close]'),
    () => press('[data-recruit-all]'),
    () => press('.hall-form,.hall-detail button'),
    () => press('dialog button'),
    () => pressSomething(stage, random),
    () => {
      const [button] = all('.creature-presentation button')
      if (button)
        button.dataset[pick(['typeInfo', 'variant'])] = pick([0, 1, 9])
    },
    () => {
      const slider = stage.querySelector('[data-rank-preview]')
      if (!slider) return
      slider.value = String(next(11))
      send(slider, 'input')
    },
  ]
}

function stubHidden() {
  Object.defineProperty(document, 'hidden', { configurable: true, value: true })
  return { release: () => delete document.hidden }
}

function forgetFocus() {
  const button = document.createElement('button')
  document.body.append(button)
  button.focus()
  button.remove()
}

async function play(module, seed, address, scene = everyday) {
  const random = createRandom(seed)
  const frames = createFrames()
  forgetFocus()
  speak(random)
  const values = createGlobals(random, frames)
  if (scene.isReady)
    Object.assign(values, {
      devicePixelRatio: 1,
      goonkPortraitAtlas: { name: 'portraits' },
      goonkPortraitVersion: 1,
    })
  const restore = stubGlobals(values)
  try {
    return await playScreen(
      page,
      async ({ stage, journal }) => {
        const [root] = stage.children
        const engine = createEngine(random, journal, scene)
        root.addEventListener('goonk-recruit-all', ({ type }) =>
          journal.push(type),
        )
        engine.view = module.createCreaturePresentation({
          root,
          command: engine.command,
          pointer: (point, button) => journal.push(['pointer', point, button]),
          openBuildings: (...request) => journal.push(['open', ...request]),
        })
        const steps = createSteps(random, {
          stage,
          engine,
          journal,
          scene,
        })
        const note = () =>
          journal.push(
            describe(stage),
            [...stage.querySelectorAll('canvas')].map(canvasState),
          )
        engine.update(engine.state)
        note()
        for (let step = 0; step < 22; step++) {
          await random.pick(steps)()
          await frames.pass()
          note()
        }
        engine.update({ mode: 'map' })
        await frames.pass()
        await settleScreen()
        note()
        await releaseScreen(address)
      },
      { devicePixelRatio: globalThis.devicePixelRatio },
    )
  } finally {
    restore()
  }
}

function adviceCheck(module) {
  const random = createRandom(7)
  return Array.from({ length: 1500 }, () => {
    const state = random.next(20) ? createView(random) : null
    const unit = random.next(20) ? createCreature(random) : null
    return module.creatureRecruitAdvice(state, unit, random.pick(['fr', 'en']))
  })
}

export default function* creaturePresentationCases() {
  yield ['recruitment advice', adviceCheck]
  yield* series(160, (...values) => withoutFocusRing(() => play(...values)))
  const names = Object.keys(scenes)
  for (const [label, action] of series(36, (module, seed, address) => {
    const scene = scenes[names[seed % names.length]]
    return withoutFocusRing(() => play(module, seed, address, scene))
  }))
    yield [`scene ${label}`, action]
}
