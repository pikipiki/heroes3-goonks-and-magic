import { series } from '../dom-inputs.mjs'
import { createRandom } from '../inputs.mjs'
import {
  drawNear,
  drawPlace,
  drawScene,
  recordedBattles,
  recordedBounds,
} from '../scene-inputs.mjs'
import { playScreen, recordedContext, takeSteps } from '../screen-play.mjs'

const sizes = [
  [300, 600],
  [390, 700],
  [1000, 400],
  [820, 1180],
]
const actions = [
  undefined,
  null,
  { kind: 'attack', actor: { x: 100, y: 100 }, targets: [{ x: 300, y: 200 }] },
  { kind: 'move', destination: { x: 300, y: 200 }, path: [{ x: 100, y: 90 }] },
]

const drawBounds = (random) =>
  Array.from({ length: random.next(6) }, () => {
    const { x, y } = drawPlace(random)
    return {
      stackId: random.next(5),
      x,
      y,
      w: random.pick([40, 80, 110, 0]),
      h: random.pick([50, 90, 0.5, 0]),
      renderX: x + random.next(30),
      renderY: y + random.next(30),
    }
  })

const withCounts = (state, { pick }) => ({
  ...state,
  activeStack: state.activeStack ?? 0,
  battleUnits: state.battleUnits?.map((unit) => ({
    ...unit,
    count: pick([undefined, null, 0, 7, 12345]),
    amount: pick([undefined, 3]),
  })),
})

function drawImages({ pick }) {
  const image = (name) => ({ name, width: 800, height: 600 })
  return pick([
    null,
    {},
    ...Array(12).fill({
      ground: image('ground'),
      background: pick([null, image('background'), { name: 'wide', width: 9 }]),
      effects: pick([undefined, image('effects')]),
    }),
  ])
}

function drawAtlasIds({ next, pick }) {
  const known = Array.from({ length: next(8) }, (_id, index) => [
    index,
    index * 7,
  ])
  return pick([null, ...Array(12).fill(new Map(known))])
}

function play(module, seed) {
  const random = createRandom(seed)
  const { next, pick } = random
  return playScreen(
    '',
    async ({ journal, time }) => {
      module.resetVerticalBattle()
      const canvas = next(3) ? document.createElement('canvas') : undefined
      const ctx = recordedContext(canvas, journal)
      const drawState = () =>
        next(4)
          ? {
              ...withCounts(drawScene(random), random),
              animating: pick([true, false, undefined]),
            }
          : pick(recordedBattles)
      let scene = {
        state: drawState(),
        bounds: drawBounds(random),
        planes: drawImages(random),
        ids: drawAtlasIds(random),
        size: pick(sizes),
      }
      const change = (part) => () => {
        scene = { ...scene, ...part() }
        paint()
      }
      const paint = () => {
        const { state, bounds, planes, ids, size } = scene
        const [near] = state.battleUnits ?? []
        const selected = pick([null, undefined, drawNear(random), near])
        const view = module.paintVerticalBattle(
          ctx,
          ...size,
          state,
          selected,
          planes,
          pick([null, ...Array(20).fill({ name: 'atlas' })]),
          ids,
          bounds,
          pick(actions),
        )
        if (!view) {
          journal.push(view)
          return
        }
        const { pick: pickUnit, units, markers, scale, left, top } = view
        journal.push([units, markers, scale, left, top])
        for (const place of [...units, ...markers].slice(0, 6))
          journal.push(
            pickUnit({ x: place.left ?? place.x, y: place.top ?? place.y }),
          )
      }
      paint()
      await takeSteps(9, random, [
        paint,
        change(() => ({ state: drawState() })),
        change(() => ({ state: { ...scene.state } })),
        change(() => ({ bounds: drawBounds(random) })),
        change(() => ({ bounds: drawBounds(random) })),
        change(() => ({ bounds: pick([recordedBounds, null, []]) })),
        change(() => ({ size: pick(sizes) })),
        change(() => ({ ids: drawAtlasIds(random) })),
        () => (time.now += pick([1, 16, 30, 60, 400])),
        () => (time.now += pick([1, 16, 30, 60, 400])),
        () => next(4) || module.resetVerticalBattle(),
      ])
    },
    {
      goonkSiegeAtlas: pick([undefined, { name: 'walls' }]),
      goonkSiegePieces: pick([
        undefined,
        [
          { index: 2, w: 40, h: 90 },
          { index: 3, w: 30, h: 60 },
        ],
      ]),
    },
  )
}

export default function* battleVerticalCases() {
  const random = createRandom(9)
  const { next } = random
  for (let index = 0; index < 3000; index++) {
    const [width, height] = [next(1500), next(1500)]
    const [from, target, point] = [1, 2, 3].map(() => drawNear(random))
    const [elapsed, duration] = [next(120) - 10, random.pick([undefined, 80])]
    const make = (unit) => {
      const { x, y } = drawNear(random)
      return {
        unit,
        x,
        y,
        r: next(30),
        left: x,
        right: x + 60,
        top: y,
        bottom: y + 60,
      }
    }
    const areas = Array.from({ length: next(6) }, (_area, unit) => make(unit))
    const markers = Array.from({ length: next(4) }, (_mark, unit) => make(unit))
    yield [
      `geometry ${index}`,
      (module) => {
        const view = module.verticalBattleGeometry(width, height)
        return [
          Object.values(view).filter(Number.isFinite),
          view.project(point),
          view.unproject(point),
          module.animatedBattlePosition(from, target, elapsed, duration),
          module.pickVerticalUnit(point, areas),
          module.pickVerticalUnit(point, areas, markers),
        ]
      },
    ]
  }
  yield* series(3000, play)
}
