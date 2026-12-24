import { createRandom } from '../inputs.mjs'
import { drawn } from '../scene-inputs.mjs'

const recordedMap = {
  rect: { x: 630, y: 26, w: 144, h: 144 },
  view: { x: 6, y: 6, w: 600, h: 540 },
  viewport: { x: 10, y: 20, w: 20, h: 18 },
  width: 144,
  height: 144,
  level: 0,
}

const drawRegion = (random, sizes) => ({
  x: random.next(80) - 20,
  y: random.next(80) - 20,
  w: random.pick(sizes),
  h: random.pick(sizes),
})

function drawMap(random) {
  const optional = (value) => (random.next(12) ? value : undefined)
  return random.pick([
    null,
    undefined,
    recordedMap,
    recordedMap,
    ...Array(12).fill({
      rect: optional(drawRegion(random, [144, 144, 72, 36, 1, 0, -3, NaN])),
      view: optional(drawRegion(random, [600, 540, 300, 80, 1, 0, -5])),
      viewport: optional(drawRegion(random, [20, 18, 40, 5, 0, 1])),
      width: random.pick([36, 72, 144, 1, 0, NaN]),
      height: random.pick([36, 72, 144, 1, 0, -2]),
      level: random.pick([0, 1, undefined]),
    }),
  ])
}

function* edges() {
  for (const [width, height] of [
    [240, 240],
    [300, 240],
    [240, 300],
  ])
    for (let offset = -2; offset <= 302; offset++)
      yield [
        `edge ${width} ${height} ${offset}`,
        (module) => [
          module.mapOverviewTarget(recordedMap, offset, 120, width, height),
          module.mapOverviewTarget(recordedMap, 120, offset, width, height),
        ],
      ]
  for (const side of [0, 1, 0.5])
    yield [
      `sides ${side}`,
      (module) => [
        module.mapOverviewGeometry(recordedMap, side, 40),
        module.mapOverviewGeometry(recordedMap, 40, side),
      ],
    ]
}

export default function* mapOverviewCases() {
  const random = createRandom(55)
  yield* edges()
  for (let index = 0; index < 20000; index++) {
    const map = drawMap(random)
    const size = () => random.pick([240, 240, 288, 144, 97, 0, NaN])
    const [width, height] = [size(), size()]
    const layout = random.pick([
      null,
      undefined,
      { x: 6, y: 6, w: 600, h: 540 },
      ...Array(6).fill(drawRegion(random, [600, 300, 120, 40, 1])),
    ])
    const point = () => random.pick([random.next(300) - 10, 0, 240, NaN])
    const [pointX, pointY] = [point(), point()]
    yield [
      `overview ${index}`,
      (module) => [
        module.mapOverviewGeometry(map, width, height),
        module.mapOverviewTarget(map, pointX, pointY, width, height),
        module.mapOverviewViewport(map, layout, width, height),
      ],
    ]
    const source = {
      name: 'source',
      width: random.pick([800, 1600, 1234]),
      height: random.pick([600, 1200, 777]),
    }
    const page = random.pick([
      undefined,
      {},
      {
        goonkMinimapLevel: random.pick([0, 1]),
        goonkMinimapAtlas: random.pick([
          undefined,
          { name: 'atlas', width: 240, height: 200 },
          { name: 'atlas', width: 240, height: 200 },
        ]),
      },
    ])
    yield [
      `paint ${index}`,
      drawn((module, ctx) => {
        ctx.canvas = { width, height }
        if (page) globalThis.window = page
        try {
          return module.paintMapOverview(ctx, source, map, layout)
        } finally {
          delete globalThis.window
        }
      }),
    ]
  }
}
