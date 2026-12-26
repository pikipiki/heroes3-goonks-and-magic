import { createRandom } from '../inputs.mjs'
import {
  drawLayout,
  drawList,
  drawNear,
  drawScene,
  drawSceneUnit,
  drawn,
  recordedBattles,
} from '../scene-inputs.mjs'

function guidanceOf(module, state) {
  const guidance = module.battleGuidance(state)
  const known = [...(state.battleUnits || []), ...(state.battleCells || [])]
  const identities = Object.values(guidance)
    .filter((value) => typeof value === 'object')
    .map((group) => [group].flat().map((item) => known.indexOf(item)))
  return [guidance, identities]
}

function* visibleActors() {
  const layout = { x: 0, y: 0, w: 100, h: 100, dx: 0, dy: 0, scale: 1 }
  for (let offset = -120; offset < 220; offset++)
    for (const [x, y] of [
      [offset, 50],
      [50, offset],
    ])
      yield [
        `visible ${x} ${y}`,
        drawn((module, ctx) =>
          module.paintActiveCreature(
            ctx,
            { ready: true, actor: { x, y } },
            layout,
          ),
        ),
      ]
}

export default function* battleGuidanceCases() {
  const random = createRandom(45)
  yield* visibleActors()
  for (let index = 0; index < 20000; index++) {
    const state = random.next(9)
      ? drawScene(random)
      : random.pick(recordedBattles)
    const layout = drawLayout(random)
    const targets = drawList(random, drawSceneUnit(random), 6)
    const chosen = state.battleUnits?.length
      ? random.pick(state.battleUnits)
      : drawNear(random)
    const selected = random.pick([
      null,
      undefined,
      drawNear(random),
      drawNear(random),
      { x: chosen.x + random.next(12), y: chosen.y },
      { x: chosen.x, y: chosen.y },
    ])
    const invalid = random.pick([undefined, true, false])
    const isMove = random.pick([undefined, true, true, false])
    const active = {
      ready: random.next(5) > 0,
      actor: random.pick([null, undefined, ...Array(7).fill(drawNear(random))]),
    }
    yield [`guidance ${index}`, (module) => guidanceOf(module, state)]
    yield [
      `marks ${index}`,
      drawn((module, ctx) => {
        module.paintActiveCreature(ctx, active, layout)
        module.paintShotTargets(ctx, targets, layout)
        module.paintMeleeTargets(ctx, targets, layout)
        module.paintSpellTargets(ctx, targets, layout, invalid)
      }),
    ]
    yield [
      `selected ${index}`,
      drawn((module, ctx) =>
        module.paintSelectedTile(ctx, selected, layout, state, isMove),
      ),
    ]
  }
}
