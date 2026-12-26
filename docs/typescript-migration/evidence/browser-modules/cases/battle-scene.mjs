import { createRandom } from '../inputs.mjs'
import {
  drawBoxes,
  drawLayout,
  drawList,
  drawNear,
  drawScene,
  drawSceneUnit,
  drawn,
  recordedBattles,
} from '../scene-inputs.mjs'

const settings = [
  '',
  ' ',
  '{}',
  '[]',
  'null',
  '5',
  '"text"',
  '{bad',
  '{"video":null,"battle":"abc","gameTweaks":[1,2]}',
  '{"video":{"resolution":{"width":5,"scaling":7},"keep":1},"other":2}',
  '{"video":"ab","battle":{"cellBorders":true,"mine":1},"gameTweaks":4}',
  '{"video":{"resolution":"xy","__proto__":{"a":1}},"battle":{"__proto__":2}}',
  '{"battle":true,"video":[{"resolution":1}],"gameTweaks":{"skipBattleIntroMusic":false}}',
]

function configure(module, content, exists, enabled) {
  const log = []
  const files = {
    readFile(path, options) {
      log.push(['read', path, options])
      if (content === undefined) throw new RangeError('missing')
      return content
    },
    analyzePath(path) {
      log.push(['analyze', path])
      return { exists }
    },
    writeFile: (...values) => log.push(['write', ...values]),
  }
  try {
    log.push(module.configureMobileBattle(files, enabled))
  } catch (error) {
    log.push(error.name)
  }
  return log
}

function* engineSettings() {
  for (const content of [undefined, ...settings])
    for (const exists of [true, false])
      for (const enabled of [true, false, 1, undefined])
        yield [
          `settings ${content} ${exists} ${enabled}`,
          (module) => configure(module, content, exists, enabled),
        ]
}

function* views(random) {
  for (let index = 0; index < 10000; index++) {
    const size = () => random.pick([1 + random.next(1400), 320, 568, 800, 555])
    const [width, height] = [size(), size()]
    const view = random.pick([undefined, 'auto', 'close', 'wide', 'whole'])
    const focus = random.pick([undefined, null, {}, drawNear(random)])
    yield [
      `view ${width} ${height} ${view}`,
      (module) => [
        module.fitNativeBattle(width, height, focus, view),
        module.nativeBattleClose(width, height, view),
      ],
    ]
  }
}

function* paintings(random) {
  for (let index = 0; index < 20000; index++) {
    const state = random.next(9)
      ? drawScene(random)
      : random.pick(recordedBattles)
    const layout = drawLayout(random)
    const units = random.pick([
      undefined,
      state.battleUnits ?? [],
      drawList(random, drawSceneUnit(random), 4),
    ])
    const boxes = random.pick([undefined, drawBoxes(random)])
    for (const paint of ['paintMovementRange', 'paintBattleGrid'])
      yield [
        `${paint} ${index}`,
        drawn((module, ctx) =>
          module[paint](ctx, state.battleCells, layout, units, boxes),
        ),
      ]
    const [manual, previous] = [0, 1].map(() =>
      random.pick([undefined, null, null, drawNear(random)]),
    )
    yield [
      `focus ${index}`,
      (module) => {
        const focus = module.battleFocus(state, manual, previous)
        return [focus, state.battleUnits?.indexOf(focus)]
      },
    ]
  }
}

function* coveredCells() {
  const layout = { x: 0, y: 0, dx: 0, dy: 0, scale: 1 }
  const units = [{ x: 200, y: 200, occupied: [900] }]
  const boxes = [{ left: 400, right: 440, top: 160, bottom: 220 }]
  for (let offset = 0; offset < 400; offset++)
    for (const [x, y] of [
      [100 + offset, 180],
      [200, 40 + offset],
      [320 + offset, 190],
      [420, 60 + offset],
    ]) {
      const cells = [
        { hex: 1, x, y, reachable: true },
        { hex: 900, x: 244, y: 900 },
      ]
      for (const paint of ['paintMovementRange', 'paintBattleGrid'])
        yield [
          `covered ${paint} ${x} ${y}`,
          drawn((module, ctx) =>
            module[paint](ctx, cells, layout, units, boxes),
          ),
        ]
    }
}

export default function* battleSceneCases() {
  const random = createRandom(43)
  yield [
    'constants',
    (module) => [module.NATIVE_BATTLE_REGION, module.BATTLE_HEX_VERTICES],
  ]
  yield* engineSettings()
  yield* views(random)
  yield* paintings(random)
  yield* coveredCells()
  for (let index = 0; index < 60; index++)
    for (const atlas of [null, { name: 'atlas' }])
      for (const ids of [undefined, null, new Map([[1, index]])])
        yield [
          `unit ${index}`,
          drawn((module, ctx) => [
            module.drawUnit(ctx, { stackId: 1 }, atlas, ids, 45, 61, 88),
            module.drawUnit(ctx, {}, atlas, ids, 45, 61, 88),
          ]),
        ]
}
