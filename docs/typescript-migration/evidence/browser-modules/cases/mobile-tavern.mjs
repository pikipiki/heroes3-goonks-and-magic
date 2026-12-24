import { describe, releaseScreen, series, speak } from '../dom-inputs.mjs'
import { createRandom, sample } from '../inputs.mjs'
import { playScreen, pressSomething, takeSteps } from '../screen-play.mjs'
import { createFrames, withoutFocusRing } from '../steady-screen.mjs'

const rects = [
  undefined,
  null,
  { x: 10, y: 20, w: 58, h: 64 },
  { x: 100.5, y: 33, w: 7, h: 9 },
  { x: 1, y: 2, w: 0, h: 9 },
  { x: 1, y: 2, w: 9, h: 0 },
]
const names = [
  'Orrin',
  'Gardien des Goonks',
  'Goonk Guardian',
  '{Picpique Keeper}',
  '<b>"&\'</b>',
  '',
  undefined,
  null,
]
const boxes = ['[0,0,58,64]', '[0,0,0,64]', '[0,0,58,0]']
const flags = [true, true, true, false, undefined, 0, 1]
const hero = {
  id: [0, 1, 12, 156, -1, 1.5, null, undefined, '3'],
  name: names,
  className: ['Knight', 'Chevalier {or}', '<i>', undefined],
  level: [0, 1, 7, undefined, null],
  rect: rects,
}
const offer = {
  canRecruit: flags,
  recruitReason: ['', 'Pas assez d’or', '<b>Full</b>', undefined],
  cost: [2500, 0, 1234567, NaN, null, undefined, '2500'],
  rumor: ['', 'Le {Graal} est <loin>', undefined],
  thievesGuild: rects,
  invite: rects,
}

function drawHeroes(random) {
  const amount = random.next(4)
  const entries = Array.from({ length: amount }, (_, index) => [
    index * (random.next(4) ? 1 : 3),
    sample(hero, random),
  ])
  return random.pick([
    Object.fromEntries(entries),
    entries.map(([, one]) => one),
  ])
}

function drawState(random) {
  const { next, pick } = random
  const state = { mode: 'dialog', dialogKind: 'tavern', turn: pick(flags) }
  if (next(8)) state.tavern = next(12) ? sample(offer, random) : null
  if (next(8)) state.tavernHeroes = next(12) ? drawHeroes(random) : null
  return state
}

function drawClosed({ pick }) {
  return pick([
    { mode: 'dialog', dialogKind: 'other' },
    { mode: 'map' },
    {},
    null,
    undefined,
  ])
}

function sizeCanvases(stage, { pick }) {
  for (const canvas of stage.querySelectorAll('canvas')) {
    canvas.dataset.box = pick(boxes)
    const [width, height] = pick([
      [58, 64],
      [57.5, 63],
      [0, 0],
    ])
    Object.defineProperties(canvas, {
      clientWidth: { configurable: true, value: width },
      clientHeight: { configurable: true, value: height },
    })
  }
}

function play(module, seed, address) {
  const random = createRandom(seed)
  const frames = createFrames()
  speak(random)
  const { next, pick } = random
  const markup = `<main id="mobile-app">${next(12) ? '<div class="mobile-play"></div>' : ''}</main>`
  const ratio = pick([0, 1, 2, undefined])
  const visit = async ({ stage, journal }) => {
    const root = stage.querySelector('#mobile-app')
    const source = document.createElement('canvas')
    Object.assign(source, { width: 1600, height: 900 })
    const tavern = module.createMobileTavern({
      root,
      command: (...values) => journal.push(['command', ...values]),
      pointer: (...values) => journal.push(['pointer', ...values]),
    })
    let state = drawState(random)
    const attempt = (name, value) => {
      try {
        journal.push([name, tavern[name](value)])
      } catch (error) {
        journal.push([name, error.name])
      }
    }
    const update = () => {
      attempt('update', state)
      journal.push(describe(stage))
    }
    const press = () => pressSomething(stage, random)
    const paint = () => {
      sizeCanvases(stage, random)
      attempt('paint', source)
      journal.push(describe(stage))
    }
    paint()
    update()
    paint()
    await takeSteps(16, random, [
      update,
      press,
      press,
      press,
      paint,
      frames.pass,
      () => {
        state = drawState(random)
        update()
      },
      () => {
        state = structuredClone(state) ?? null
        update()
      },
      () => {
        state = drawClosed(random)
        update()
      },
      () => {
        speak(random)
        update()
      },
      () => stage.querySelector('summary')?.click(),
      () => stage.querySelector('.mobile-tavern')?.click(),
      () => {
        const button = stage.querySelector('[data-tavern-recruit]')
        button?.removeAttribute('disabled')
        button?.click()
      },
    ])
    state = null
    update()
    await releaseScreen(address)
  }
  return playScreen(markup, (screen) => withoutFocusRing(() => visit(screen)), {
    ...frames.values,
    devicePixelRatio: ratio,
  })
}

const area = { x: 10, y: 21, w: 7, h: 6 }
const fullState = (values = {}) => ({
  mode: 'dialog',
  dialogKind: 'tavern',
  turn: true,
  tavern: { canRecruit: true, cost: 2500, thievesGuild: area, invite: area },
  tavernHeroes: {
    0: { id: 12, name: 'Orrin', className: 'Knight', rect: rects[2] },
    1: { id: 13, name: 'Goonk Guardian', rect: { x: 1, y: 2, w: 1, h: 1 } },
    3: { id: 1.5, name: 'Solmyr', level: 3, rect: { x: 1, y: 2, w: 1, h: 0 } },
  },
  ...values,
})
const pressed = [
  '[data-tavern-close]',
  '[data-tavern-equipment="0"]',
  '[data-tavern-equipment="3"]',
  '[data-tavern-recruit="0"]',
  '[data-tavern-recruit="1"]',
  '[data-tavern-recruit="3"]',
  '[data-tavern-extra="thievesGuild"]',
  '[data-tavern-extra="invite"]',
]
const laterStates = {
  same: {},
  'other turn': { turn: false },
  'no heroes': { tavernHeroes: null },
  'no offer': { tavern: null },
  'no recruitment': { tavern: { canRecruit: false } },
}

function showImages() {
  const { prototype } = HTMLImageElement
  const names = ['complete', 'naturalWidth']
  const kept = names.map((name) =>
    Object.getOwnPropertyDescriptor(prototype, name),
  )
  for (const name of names)
    Object.defineProperty(prototype, name, {
      configurable: true,
      get: () => 512,
    })
  return () =>
    names.forEach((name, index) =>
      Object.defineProperty(prototype, name, kept[index]),
    )
}

function playScene(module, address, later) {
  const frames = createFrames()
  const visit = async ({ stage, journal }) => {
    const hideImages = showImages()
    const root = stage.querySelector('#mobile-app')
    const source = document.createElement('canvas')
    Object.assign(source, { width: 1600, height: 900 })
    const tavern = module.createMobileTavern({
      root,
      command: (...values) => journal.push(['command', ...values]),
      pointer: (...values) => journal.push(['pointer', ...values]),
    })
    const paint = () => {
      journal.push(tavern.paint(source))
      for (const canvas of stage.querySelectorAll('canvas'))
        journal.push([canvas.width, canvas.height, canvas.className])
    }
    const resize = (width, height) => {
      for (const canvas of stage.querySelectorAll('canvas'))
        Object.defineProperties(canvas, {
          clientWidth: { configurable: true, value: width },
          clientHeight: { configurable: true, value: height },
        })
      paint()
    }
    try {
      tavern.update(fullState())
      const { firstElementChild: panel } = stage.querySelector('.mobile-play')
      for (const [width, height] of [
        [58, 64],
        [58, 64],
        [58, 65],
        [59, 65],
      ])
        resize(width, height)
      const [...controls] = pressed.map((name) => stage.querySelector(name))
      tavern.update(fullState(later))
      for (const control of controls) {
        control.removeAttribute('disabled')
        panel.append(control)
        control.click()
      }
      journal.push(describe(stage))
      tavern.update({ mode: 'map' })
      journal.push(tavern.paint(source), describe(stage))
      for (const control of controls) control.click()
      tavern.update(fullState(later))
      paint()
      journal.push(describe(stage))
      tavern.update(null)
      await releaseScreen(address)
    } finally {
      hideImages()
    }
  }
  return playScreen(
    '<main id="mobile-app"><div class="mobile-play"></div></main>',
    (screen) => withoutFocusRing(() => visit(screen)),
    frames.values,
  )
}

export default function* mobileTavernCases() {
  for (const [name, later] of Object.entries(laterStates))
    yield [name, (module, address) => playScene(module, address, later)]
  yield* series(400, play)
}
