import { describe, series, speak } from '../dom-inputs.mjs'
import { createRandom } from '../inputs.mjs'
import {
  drawNear,
  drawPlace,
  drawScene,
  recordedBattles,
  recordedBounds,
} from '../scene-inputs.mjs'
import { playScreen, takeSteps } from '../screen-play.mjs'

const page = `<div id="root"><canvas id="scene"></canvas>
<div class="mobile-play"></div></div>`
const views = ['whole', 'whole', 'whole', 'whole', 'close', 'auto']
const rootSizes = [
  [390, 844],
  [390, 844],
  [390, 844],
  [820, 1180],
  [600, 600],
  [844, 390],
  [0, 0],
]
const playHeights = [700, 700, 440, 280, 279, 0]
const canvasSizes = [
  [390, 271],
  [390, 271],
  [390, 271],
  [820, 569],
  [390, 400],
  [900, 271],
  [0, 271],
  [390, 0],
]
const tracking = [
  null,
  undefined,
  {
    kind: 'shoot',
    label: 'Tir',
    preview: true,
    actor: { x: 100, y: 100 },
    targets: [{ x: 300, y: 200 }],
  },
  { label: '' },
  { kind: 'attack', actor: { x: 100, y: 100 }, targets: [{ x: 300, y: 200 }] },
  {
    kind: 'move',
    label: 'Marche',
    destination: { x: 300, y: 200 },
    path: [{ x: 100, y: 90 }],
  },
]
const readyFields = {
  round: 1,
  canAct: true,
  manualControl: true,
  autoCombat: false,
  tacticsMode: false,
  spellTargeting: false,
  animating: false,
  activeStack: 1,
  activeUnit: { controlled: true },
}
const boxes = ['[10,20,390,271]', '[0,0,195,135]', '[0,0,0,0]']
const keys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Enter']

function measure(element, [width, height]) {
  for (const [name, value] of [
    ['clientWidth', width],
    ['clientHeight', height],
  ])
    Object.defineProperty(element, name, { configurable: true, value })
}

function drawState(random) {
  const { next, pick } = random
  const scene = next(3) ? drawScene(random) : pick(recordedBattles)
  const mode = next(7) ? 'battle' : 'map'
  if (!next(3) || !scene.battleUnits?.length) return { ...scene, mode }
  const [actor, ...others] = scene.battleUnits
  return {
    ...scene,
    ...readyFields,
    mode,
    battleUnits: [
      { ...actor, stackId: 1, enemy: false },
      ...others.map((unit, index) => ({
        ...unit,
        stackId: index + 2,
        name: 'Archer',
        enemy: true,
        count: 9,
        canShootAt: next(2) === 0,
        canMeleeAt: true,
        attackLosses: { actor: 1, min: 1, max: 1 + next(8) },
        countBounds: { x: unit.x - 10, y: unit.y + 9, w: 20, h: 13 },
      })),
    ],
  }
}

function drawDetail(random) {
  const size = random.pick([100, 300, 800])
  const box = { ...drawPlace(random), w: size, h: size / 2 }
  return random.pick([null, undefined, box])
}

function pointerSender({ canvas, journal, random }) {
  const { next, pick } = random
  return (type, place) => {
    const event = new Event(type, { bubbles: true, cancelable: true })
    Object.assign(event, {
      pointerId: next(9) ? 1 : 2,
      isPrimary: next(12) ? pick([true, undefined]) : false,
      button: next(12) ? 0 : 2,
      ...place,
    })
    canvas().dispatchEvent(event)
    journal.push([type, event.defaultPrevented])
  }
}

const drawTouch = ({ next, pick }) => ({
  clientX: pick([12, 100, 205, 380, 398]) + next(3),
  clientY: pick([22, 60, 155, 288]) + next(3),
})

function createCanvasHold({ journal, random, scene }) {
  const held = random.pick([true, true, false, undefined])
  const hold = { canvas: scene }
  hold.equip = (element) => {
    hold.canvas = element
    measure(element, random.pick(canvasSizes))
    element.dataset.box = random.pick(boxes)
    Object.assign(element, {
      setPointerCapture: (pointer) => journal.push(['capture', pointer]),
      releasePointerCapture: (pointer) => journal.push(['release', pointer]),
      hasPointerCapture: held === undefined ? undefined : () => held,
    })
  }
  return hold
}

function createGestures({ hold, journal, random, leave }) {
  const { next, pick } = random
  const sendPointer = pointerSender({
    canvas: () => hold.canvas,
    journal,
    random,
  })
  const signal = (target, name) => () => target.dispatchEvent(new Event(name))
  const interruptions = [
    signal(window, 'blur'),
    signal(window, 'goonk-second-touch'),
    signal(document, 'visibilitychange'),
    () => sendPointer('pointercancel'),
    () => sendPointer('lostpointercapture'),
    () => (hold.canvas.dataset.box = '[4,4,390,271]'),
    leave,
  ]
  const interrupt = () => pick(interruptions)()
  const tap = () => {
    const start = drawTouch(random)
    sendPointer('pointerdown', start)
    if (!next(5)) interrupt()
    const shift = pick([0, 0, 0, 9, 10])
    const end = { ...start, clientX: start.clientX + shift }
    if (next(2)) sendPointer('pointermove', end)
    sendPointer('pointerup', next(4) ? start : end)
  }
  const typeKey = () => {
    const options = { key: pick(keys), bubbles: true, cancelable: true }
    const event = new KeyboardEvent('keydown', options)
    hold.canvas.dispatchEvent(event)
    journal.push(['key', event.defaultPrevented])
  }
  return { interrupt, tap, typeKey }
}

function openView(module, { journal, random, root, scene, field }) {
  if (!random.next(6)) root.dataset.battleDualMode = 'legacy'
  const links = document.head.children.length
  const dual = module.createBattleDualView({
    root,
    scene,
    getState: () => field.state,
    ...(random.next(8) ? { getView: () => field.view } : {}),
    onFocus: (...focus) => journal.push(['focus', ...focus]),
  })
  const link = document.head.children[links]
  const [, served] = link.href.split('/web/')
  journal.push([Object.keys(dual), link.rel, served])
  link.remove()
  return dual
}

const playField = (module, random) => async (screen) => {
  const { stage, journal, time } = screen
  const { next, pick } = random
  const root = stage.querySelector('#root')
  const scene = stage.querySelector('#scene')
  const playArea = stage.querySelector('.mobile-play')
  if (!next(5)) playArea.remove()
  const field = { state: drawState(random), view: pick(views) }
  const hold = createCanvasHold({ journal, random, scene })
  const resize = () => {
    measure(root, pick(rootSizes))
    measure(playArea, [390, pick(playHeights)])
  }
  resize()
  const dual = openView(module, { journal, random, root, scene, field })
  const relate = () => {
    const shown = stage.querySelector('#battle-strategic-scene')
    if (shown && shown !== hold.canvas) hold.equip(shown)
    const { width, height } = hold.canvas
    journal.push([dual.active, width, height, describe(stage)])
  }
  const sync = () => {
    journal.push(dual.sync())
    relate()
  }
  const paint = () => {
    speak(random)
    const [near] = field.state.battleUnits ?? []
    const original = { name: 'native', width: 800, height: pick([600, 1200]) }
    const selected = pick([null, undefined, drawNear(random), near])
    const order = [selected, pick(tracking), pick([undefined, true, false])]
    journal.push(dual.paint(original, drawDetail(random), ...order))
    relate()
  }
  const leave = () => {
    field.state = { ...field.state, mode: 'map' }
    sync()
  }
  const gestures = createGestures({ hold, journal, random, leave })
  const { interrupt, tap, typeKey } = gestures
  const change = () => (field.state = drawState(random))
  sync()
  if (next(3)) paint()
  await takeSteps(14, random, [
    ...[paint, paint, paint, sync, tap, tap, tap, typeKey, typeKey],
    ...[interrupt, change, change],
    () => (field.view = pick(views)),
    () => (resize(), sync()),
    () => hold.canvas === scene || hold.equip(hold.canvas),
    () => (time.now += pick([1, 119, 120, 400])),
  ])
  leave()
  tap()
  typeKey()
}

function play(module, seed) {
  const random = createRandom(seed)
  return playScreen(page, playField(module, random), {
    devicePixelRatio: random.pick([2, 2, 1, 3, 0]),
    innerHeight: random.pick([600, 0, 300]),
    goonkBattleSpriteBounds: random.pick([undefined, recordedBounds]),
  })
}

export default function* battleDualViewCases() {
  const random = createRandom(15)
  const { next, pick } = random
  for (let index = 0; index < 3000; index++) {
    const [width, height] = [next(1200), next(900)]
    const focus = pick([null, undefined, drawNear(random), drawNear(random)])
    const points = Array.from({ length: next(5) }, () =>
      pick([...Array(8).fill(drawNear(random)), { x: NaN, y: 3 }, { x: 3 }]),
    )
    const override = pick([undefined, null, 0.01, 0.6, 1, 5])
    const units = pick([
      null,
      ...Array(9).fill(
        Array.from({ length: next(6) }, (_unit, order) => ({
          id: order,
          ...drawNear(random),
        })),
      ),
    ])
    const [viewX, viewY] = [next(1300) - 50, next(1000) - 50]
    const point = pick([null, ...Array(9).fill(drawNear(random))])
    const scale = pick([0.1, 0.3, 0.5, 1, 2])
    const edge = [pick([0, -1, 390]), pick([279, 280, 281])]
    yield [
      `geometry ${index}`,
      (module) => [
        module.fitBattleDetail(width + 1, height + 1, focus, points, override),
        module.fitBattleDetail(width + 1, height + 1, focus),
        module.battleOverviewPoint(viewX, viewY, width + 1, height + 1),
        module.battleOverviewPoint(viewX, viewY, width + 1, height + 1, true),
        module.overviewCreature(point, units, scale),
        module.portraitBattleSplit(width, height),
        module.portraitBattleSplit(...edge),
      ],
    ]
  }
  yield* series(1500, play)
}
