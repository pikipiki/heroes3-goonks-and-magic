import { createRandom, oddValues } from '../inputs.mjs'
import { drawLayout, drawNear } from '../scene-inputs.mjs'

const focuses = [undefined, null, {}, { y: 3, x: null }, { x: 5 }]

function* constants() {
  yield ['regions', (module) => [module.BATTLE_REGION, module.TOWN_REGION]]
  for (const state of [...oddValues, 3, 4, 5, 6, 7, 8, 9, 10, '5', 'toString'])
    yield [`reason ${state}`, (module) => module.buildReason(state)]
}

function* fits(random) {
  for (let index = 0; index < 20000; index++) {
    const size = () => random.pick([1 + random.next(1500), 320, 568, 0, NaN])
    const [width, height] = [size(), size()]
    const region = {
      x: random.pick([0, 0, 40]),
      y: random.pick([0, 5]),
      w: 10 + random.next(900),
      h: 10 + random.next(700),
    }
    const zoom = random.pick([undefined, 1, 1.4, 2.5, 0.5])
    const focus = random.pick([...focuses, drawNear(random), drawNear(random)])
    const whole = random.pick([undefined, true, false])
    yield [
      `fit ${index}`,
      (module) => [
        module.fitRegion(width, height, region, zoom, focus),
        module.fitTown(width, height, focus, whole),
      ],
    ]
  }
}

function* points(random) {
  for (let index = 0; index < 20000; index++) {
    const layout = drawLayout(random)
    const { x, y } = drawNear(random)
    const edges = [
      layout.dx,
      layout.dx + layout.w * layout.scale,
      layout.dx - 1,
      x,
      x,
    ]
    const sides = [
      layout.dy,
      layout.dy + layout.h * layout.scale,
      layout.dy - 1,
      y,
      y,
    ]
    const [viewX, viewY] = [random.pick(edges), random.pick(sides)]
    yield [
      `point ${index}`,
      (module) => [
        module.scenePoint(viewX, viewY, layout),
        module.mapDrag(viewX, viewY, layout.scale),
        module.battleHex({ x: viewX, y: viewY }),
      ],
    ]
  }
  yield ['no hex', (module) => module.battleHex({ x: NaN, y: 1 })]
}

export default function* mobileLayoutCases() {
  const random = createRandom(41)
  yield* constants()
  yield* fits(random)
  yield* points(random)
  for (let index = 0; index < 5000; index++) {
    const unit = {
      count: random.next(40),
      cost: random.pick([
        undefined,
        null,
        [],
        [0, 5, 20],
        [1, 0, 700],
        [1],
        [-1, 2],
      ]),
    }
    const resources = random.pick([undefined, [], [9, 7], [1, 100, 3000]])
    yield [
      `affordable ${index}`,
      (module) => module.affordable(unit, resources),
    ]
  }
}
