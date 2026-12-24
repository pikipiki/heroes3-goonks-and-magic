import { createRandom } from '../inputs.mjs'
import {
  drawLayout,
  drawList,
  drawScene,
  drawSceneUnit,
  drawn,
  recordedBattles,
} from '../scene-inputs.mjs'

function drawWalls(random) {
  const spread = random.pick([20, 44, 44, 60, 80, 120])
  return Array.from({ length: 2 + random.next(8) }, (_wall, index) => ({
    x: 100 + index * spread + random.next(9),
    y: 120 + random.next(60),
    hex: index,
    siegeWall: random.next(9) > 0,
    wallPart: random.pick([0, 1, 2, 3, 5, 6, 7, 7]),
    wallState: random.pick([-1, 0, 1, 1, 2, 2, 2, 3, undefined, null]),
    kind: random.pick([0, 0, 1, 4, undefined]),
  }))
}

export default function* battleSiegeCases() {
  const random = createRandom(44)
  for (let index = 0; index < 20000; index++) {
    const scene = random.next(9)
      ? drawScene(random)
      : random.pick(recordedBattles)
    const state = random.next(4)
      ? { ...scene, battleCells: drawWalls(random) }
      : scene
    const units = drawList(random, drawSceneUnit(random), 4)
    const options = random.pick([
      undefined,
      {},
      { allies: true },
      { allies: false },
    ])
    const layout = drawLayout(random)
    const project = ({ x, y }) => ({
      x: layout.dx + (x - layout.x) * layout.scale,
      y: layout.dy + (y - layout.y) * layout.scale + x * 0.1,
    })
    const atlas = random.pick([null, undefined, { name: 'atlas' }, { name: 1 }])
    const pieces = drawList(
      random,
      () => ({
        index: random.pick([2, 3, 8, 1]),
        w: 10 + random.next(150),
        h: 10 + random.next(150),
      }),
      6,
    )
    yield [
      `targets ${index}`,
      (module) => {
        const picked = module.siegePickerTargets(scene, units, options)
        return [module.siegeTargets(scene), picked, picked === units]
      },
    ]
    yield [
      `crosshair ${index}`,
      drawn((module, ctx) => module.paintSiegeTargets(ctx, scene, project)),
    ]
    yield [
      `walls ${index}`,
      drawn((module, ctx) =>
        module.paintVerticalFortifications(
          ctx,
          state,
          project,
          layout.scale,
          atlas,
          pieces,
        ),
      ),
    ]
  }
}
