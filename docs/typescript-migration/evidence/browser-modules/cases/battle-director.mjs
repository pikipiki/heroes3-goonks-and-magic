import { createRandom, sample } from '../inputs.mjs'
import {
  createCanvas,
  drawLayout,
  drawList,
  drawNear,
  drawPlace,
  recordedBattles,
} from '../scene-inputs.mjs'

const kinds = ['move', 'attack', 'spell']
const flags = [true, true, false, undefined]
const unitFields = {
  stackId: [0, 1, 2, 3, undefined],
  name: ['Archer', 'Élan', '', undefined],
  enemy: [true, false, undefined],
  canShootAt: [true, false, false, undefined],
}

function drawPoint(random) {
  if (random.next(10)) return drawNear(random)
  return random.pick([null, undefined, { x: NaN, y: 3 }, { x: 2 }, {}])
}

function drawUnit(random) {
  const place = random.next(12) ? drawNear(random) : { x: 90 }
  return { ...place, ...sample(unitFields, random) }
}

const drawTarget = (random) => ({
  ...drawUnit(random),
  ...(random.next(3)
    ? {}
    : { cells: drawList(random, () => drawPlace(random), 3) }),
})

const orNothing = (random, make) =>
  random.next(5) ? make() : random.pick([undefined, null])

function drawAction(random) {
  const points = () => drawList(random, () => drawPoint(random), 5)
  return {
    kind: random.next(8)
      ? random.pick(kinds)
      : random.pick(['idle', '', undefined]),
    label: random.pick(['Soin', '', undefined]),
    actor: orNothing(random, () => drawUnit(random)),
    targets: orNothing(random, () =>
      drawList(random, () => drawTarget(random), 4),
    ),
    destination: drawPoint(random),
    path: orNothing(random, points),
  }
}

const drawCamera = (random) => ({
  ...drawAction(random),
  sequence: random.next(3),
  active: random.pick(flags),
  previewPath: orNothing(random, () =>
    drawList(random, () => drawPlace(random), 4),
  ),
})

const drawState = (random) => ({
  mode: random.next(12) ? 'battle' : 'map',
  activeStack: random.pick([0, 1, 1, 2, undefined]),
  activeUnit: random.pick([undefined, { name: 'Ange' }, {}]),
  spellTargeting: random.pick([true, false, false, undefined]),
  focus: random.pick([undefined, null, { x: 80, y: 406 }]),
  battleUnits: orNothing(random, () =>
    drawList(random, () => drawUnit(random), 5),
  ),
  battleCamera: orNothing(random, () => drawCamera(random)),
})

function play(module, seed, states) {
  const random = createRandom(seed)
  let now = 0
  const director = module.createBattleDirector({ clock: () => now })
  const results = []
  let state = states ? random.pick(states) : drawState(random)
  for (let step = 0; step < 14; step++) {
    const turn = random.next(9)
    if (turn === 0) director.explore(drawNear(random))
    if (turn === 1) director.follow()
    if (turn === 2) director.reset()
    if (turn === 3) director.confirm(state, drawPoint(random))
    if (turn > 5) state = states ? random.pick(states) : drawState(random)
    now += random.pick([0, 100, 4900, 5000, 5001])
    results.push(
      director.frame(state, random.next(2) ? drawPoint(random) : null),
    )
  }
  return results
}

function paint(module, seed) {
  const random = createRandom(seed)
  const log = []
  const canvas = new Proxy(createCanvas(log), {
    get: (target, name) =>
      name === 'measureText'
        ? (text) => ({ width: String(text).length * 6 })
        : target[name],
    set: (target, name, value) => Reflect.set(target, name, value),
  })
  const base = drawLayout(random)
  const layout = random.next(3)
    ? base
    : {
        ...base,
        project: ({ x, y }) => ({ x: 400 - y * base.scale, y: x * base.scale }),
      }
  const view = {
    ...drawAction(random),
    targets: orNothing(random, () =>
      drawList(
        random,
        () => ({ ...drawTarget(random), ...drawNear(random) }),
        4,
      ),
    ),
    path: orNothing(random, () => drawList(random, () => drawPlace(random), 5)),
    preview: random.pick(flags),
  }
  return [
    module.paintBattleAction(canvas, random.next(40) ? view : null, layout),
    log,
  ]
}

function aimAt(module, gap) {
  const director = module.createBattleDirector({ clock: () => 0 })
  const actor = { stackId: 1, x: 100, y: 100 }
  const target = { stackId: 2, x: 100 + gap, y: 100 }
  const state = {
    mode: 'battle',
    activeStack: 1,
    battleUnits: [actor, target],
  }
  const live = { sequence: 1, active: true, kind: 'attack', targets: [target] }
  const stranger = { x: 100 + gap, y: 100 }
  return [
    director.frame(state, target),
    director.frame(state, { x: 100 + 2 * gap, y: 100 }),
    director.frame({ ...state, battleCamera: { ...live, actor } }),
    director.frame({
      ...state,
      battleCamera: { ...live, sequence: 2, targets: [stranger], actor },
    }),
  ]
}

function enterBattle(module, battleCamera) {
  const director = module.createBattleDirector({ clock: () => 0 })
  const battle = { mode: 'battle', activeStack: 1, battleCamera }
  const results = [director.frame(battle)]
  director.frame({ mode: 'map' })
  director.explore({ x: 40, y: 50 })
  results.push(director.frame(battle))
  director.reset()
  director.explore({ x: 60, y: 70 })
  results.push(director.frame(battle))
  return results
}

function paintEdge(module, x, y) {
  const log = []
  const layout = { x: 0, y: 0, w: 100, h: 90, dx: 10, dy: 20, scale: 1 }
  const view = { kind: 'move', actor: { x, y } }
  module.paintBattleAction(createCanvas(log), view, layout)
  return log
}

export default function* battleDirectorCases() {
  for (const gap of [0, 0.5, 1, 1.5, 2, 17, 18, 19, 64, 65, 65.5, 66, 67])
    yield [`aim ${gap}`, (module) => aimAt(module, gap)]
  for (const camera of [undefined, { sequence: 1, kind: 'move', active: true }])
    yield ['enter', (module) => enterBattle(module, camera)]
  for (const x of [-23, -22, -21, 121, 122, 123])
    yield [`across ${x}`, (module) => paintEdge(module, x, 40)]
  for (const y of [-23, -22, -21, 111, 112, 113])
    yield [`down ${y}`, (module) => paintEdge(module, 40, y)]
  for (let seed = 1; seed <= 20000; seed++) {
    yield [`play ${seed}`, (module) => play(module, seed)]
    yield [`paint ${seed}`, (module) => paint(module, seed)]
    if (seed <= 500)
      yield [`engine ${seed}`, (module) => play(module, seed, recordedBattles)]
  }
}
