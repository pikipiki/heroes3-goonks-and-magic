import { series, speak } from '../../dom-inputs.mjs'
import { createRandom, sample } from '../../inputs.mjs'
import { drawLayout, drawScene, recordedBattles } from '../../scene-inputs.mjs'
import { playScreen, recordedContext, takeSteps } from '../../screen-play.mjs'

const transforms = [
  { a: 1, b: 0, c: 0, d: 1 },
  { a: 2, b: 0, c: 0, d: 1.5 },
  { a: -2, b: 0, c: 0, d: 2 },
  { a: 2, b: 0, c: 0, d: -2 },
  { a: 0, b: 1, c: -1, d: 0 },
  { a: 1, b: 0, c: 2e-6, d: 1 },
  { a: 1, b: 1e-7, c: 1e-7, d: 1 },
]
const tokens = {
  '--ui-font-body-small': [
    '400 12px/16px Georgia',
    'bold 10.5px/1.4 serif',
    '',
    'medium',
  ],
  '--ui-surface': ['#102030', ''],
  '--ui-error': ['#ff0000', ''],
  '--ui-success': ['#00ff00', ''],
  '--ui-space-2': ['8px', '12px', 'auto', ''],
}
const readyFields = {
  mode: 'battle',
  round: 1,
  canAct: true,
  manualControl: true,
  autoCombat: false,
  tacticsMode: false,
  animating: false,
  activeStack: 1,
}

const drawBox = ({ next, pick }, left, top) => ({
  x: left,
  y: top,
  w: pick([20, 24, 30, 41]),
  h: pick([13, 13, 13, 6, 0]) + next(2),
})

const drawLosses = ({ next, pick }) =>
  pick([
    undefined,
    null,
    ...Array(10).fill({ actor: 1, min: next(4), max: next(9) }),
    { actor: 2, min: 1, max: 2 },
    { actor: 1, min: -1, max: 2 },
    { actor: 1, min: 1, max: NaN },
    { actor: 1, min: 0.5, max: 2 },
  ])

const drawEffect = ({ next, pick }) =>
  pick([
    undefined,
    null,
    ...Array(10).fill({
      spellId: pick([5, 5, 5, 6]),
      unitsDelta: pick([0, 0, next(5), -next(9)]),
      hpDelta: pick([0, next(40), -next(40)]),
    }),
    { spellId: 5, unitsDelta: 1.5, hpDelta: 2 },
    { spellId: 5, unitsDelta: 0, hpDelta: NaN },
  ])

function drawUnit(random, stackId) {
  const { next, pick } = random
  const [left, top] = [next(9) * 30, next(6) * 22]
  return {
    stackId,
    x: left,
    y: top,
    name: pick(['Archer', 'Élémentaire', undefined]),
    enemy: stackId === 1 ? pick([false, false, false, true]) : next(5) > 0,
    count: pick([undefined, null, 0, 3, 8, 8, 40, 40]),
    canShootAt: pick([true, true, false]),
    canMeleeAt: pick([true, true, false]),
    attackLosses: drawLosses(random),
    spellEstimate: drawEffect(random),
    countBounds: next(8) ? drawBox(random, left, top) : undefined,
  }
}

function drawState(random) {
  const { next, pick } = random
  if (!next(8)) return pick(recordedBattles)
  if (!next(8)) return drawScene(random)
  return {
    ...readyFields,
    ...(next(4)
      ? {}
      : sample(
          {
            mode: ['battle', 'map'],
            round: [0, 1],
            canAct: [true, false],
            animating: [true, false],
            autoCombat: [true, false],
            tacticsMode: [true, false],
            activeStack: [1, 2, 99],
          },
          random,
        )),
    activeUnit: pick([
      undefined,
      null,
      {},
      { controlled: true },
      { controlled: null },
      { controlled: false },
    ]),
    spellTargeting: next(3) === 0,
    selectedSpellId: 5,
    battleUnits: next(20)
      ? Array.from({ length: 1 + next(9) }, (_unit, index) =>
          drawUnit(random, index + 1),
        )
      : undefined,
  }
}

const drawField = (random) => {
  const { next, pick } = random
  const layout = next(3)
    ? { x: 0, y: 0, dx: 0, dy: 0, w: 320, h: 200, scale: pick([1, 1.4, 0.4]) }
    : drawLayout(random)
  return next(3)
    ? layout
    : { ...layout, project: (point) => ({ x: point.y + 5, y: point.x / 2 }) }
}

const drawAreas = (random) =>
  random.pick([
    undefined,
    {},
    {
      occlusion: Array.from({ length: random.next(8) }, () => ({
        ...drawBox(random, random.next(300), random.next(180)),
        kind: random.pick(['count', 'count', 'sprite']),
        stackId: 1 + random.next(9),
      })),
    },
    {
      counters: Array.from({ length: random.next(8) }, () => ({
        ...drawBox(random, random.next(300), random.next(180)),
        stackId: 1 + random.next(9),
      })),
    },
  ])

function play(module, seed) {
  const random = createRandom(seed)
  const { next, pick } = random
  return playScreen('<canvas></canvas>', async ({ stage, journal }) => {
    const canvas = stage.querySelector('canvas')
    for (const [name, values] of Object.entries(tokens))
      canvas.style.setProperty(name, pick(values))
    canvas.width = 640
    canvas.height = 400
    if (next(3))
      for (const [name, value] of [
        ['clientWidth', 320],
        ['clientHeight', 200],
      ])
        Object.defineProperty(canvas, name, { configurable: true, value })
    const ctx = recordedContext(next(6) ? canvas : undefined, journal)
    ctx.font = pick(['400 12px Georgia', 'badfont'])
    ctx.getTransform = pick([
      undefined,
      () => (ctx.canvas ? pick(transforms) : transforms[0]),
    ])
    let scene = [drawState(random), drawField(random), drawAreas(random)]
    const paint = () => {
      speak(random)
      const [state] = scene
      journal.push(
        module.paintEnemyLosses(ctx, ...scene),
        module.enemyLossDescription(state),
        module.enemyLossEstimates(state, pick([true, false, undefined])),
        module.spellUnitEstimates(state),
      )
    }
    const change = (index, draw) => () => {
      scene = scene.with(index, draw(random))
      paint()
    }
    const choose = (value, signal) => () => {
      localStorage.setItem('heroes-goonk.battle-loss-estimates', value)
      window.dispatchEvent(new Event(signal))
      paint()
    }
    paint()
    await takeSteps(8, random, [
      paint,
      change(0, drawState),
      change(0, drawState),
      change(1, drawField),
      change(2, drawAreas),
      choose('false', 'storage'),
      choose('true', 'goonk-battle-loss-preference'),
      choose('true', 'storage'),
    ])
    localStorage.clear()
    window.dispatchEvent(new Event('storage'))
  })
}

function layoutCase(seed) {
  const random = createRandom(seed)
  const { next, pick } = random
  const crowded = seed % 10 === 0
  const count = crowded ? 12 : next(9)
  const spread = crowded ? 80 : pick([40, 80, 300])
  const boxes = () =>
    Array.from({ length: count }, (_box, index) => ({
      ...drawBox(random, next(spread), next(spread / 2)),
      stackId: index,
    }))
  const entries = Array.from(
    { length: crowded ? 12 : next(8) },
    (_entry, index) => ({
      unit: { stackId: 11 - index },
      label: `${index}`,
      w: pick([20, 27, 27.5]),
      h: pick([12, 14]),
    }),
  )
  const bounds = { x: 0, y: 0, w: spread + 20, h: spread / 2 + 20 }
  const frames = [boxes(), boxes()]
  return (module) => {
    let previous
    return [frames[0], frames[0], frames[1]].map((counters) => {
      const result = module.layoutCounterLosses(
        entries,
        bounds,
        counters,
        previous,
      )
      previous = result.placed
      return result
    })
  }
}

export default function* battleLossesCases() {
  for (let seed = 1; seed <= 1500; seed++) yield [`${seed}`, layoutCase(seed)]
  for (let gap = 0; gap < 2000; gap++) {
    const random = createRandom(gap)
    const [first, second] = [1, 2].map(() =>
      drawBox(random, random.next(60), random.next(24)),
    )
    yield [
      `overlap ${gap}`,
      (module) => [
        module.overlaps(first, second),
        module.overlaps(first, second, gap % 5),
      ],
    ]
  }
  yield* series(2500, play)
}
