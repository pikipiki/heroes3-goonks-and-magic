import { createRandom, sample } from '../inputs.mjs'
import {
  drawLayout,
  drawList,
  drawPlace,
  drawScene,
  drawn,
  recordedBattles,
  recordedBounds,
} from '../scene-inputs.mjs'

const spriteFields = {
  stackId: [0, 1, 2, 3],
  w: [30, 120, 120, 1, 0, -4, NaN],
  h: [40, 90, 90, 1, 0],
  renderX: [110, 300.5, null, NaN, '4'],
  renderY: [130, 90, Infinity],
}

export default function* battleFloorCases() {
  const random = createRandom(46)
  for (let index = 0; index < 20000; index++) {
    const state = random.next(9)
      ? drawScene(random)
      : random.pick(recordedBattles)
    const layout = drawLayout(random)
    const sprites = random.pick([
      undefined,
      null,
      'text',
      recordedBounds,
      ...Array(6).fill(
        drawList(
          random,
          () => ({ ...drawPlace(random), ...sample(spriteFields, random) }),
          6,
        ),
      ),
    ])
    const complete = random.pick([true, undefined, false])
    const explicit = random.next(3) === 0
    yield [
      `occlusion ${index}`,
      (module) => module.battleSpriteOcclusion(state.battleUnits, sprites),
    ]
    yield [
      `floor ${index}`,
      drawn((module, ctx) => {
        globalThis.goonkBattleSpriteBounds = explicit ? undefined : sprites
        globalThis.goonkBattleSpriteBoundsComplete = complete
        return explicit
          ? module.paintBattleFloor(ctx, state, layout, sprites)
          : module.paintBattleFloor(ctx, state, layout)
      }),
    ]
  }
}
