import { createRandom } from '../inputs.mjs'
import { drawBattle, drawPoint } from '../battle-inputs.mjs'
import native from '../../../../../tests/fixtures/browser-declarations/native-battle.json' with { type: 'json' }

function* nativeCases() {
  for (const [order, state] of native.states.entries())
    for (const target of [...state.battleCells, ...state.battleUnits])
      for (const [offsetX, offsetY] of [
        [0, 0],
        [15, 5],
        [-9, 12],
        [16, 0],
      ])
        for (const spellTargeting of [false, true])
          yield [
            `native ${order} ${target.x} ${target.y} ${offsetX} ${spellTargeting}`,
            (module) =>
              module.contextualBattleAction(
                { ...state, spellTargeting },
                { x: target.x + offsetX, y: target.y + offsetY },
              ),
          ]
}

export default function* battleActionCases() {
  const random = createRandom(31)
  yield* nativeCases()
  for (let index = 0; index < 40000; index++) {
    const state = drawBattle(random)
    const point = drawPoint(random)
    yield [
      `action ${index}`,
      (module) => module.contextualBattleAction(state, point),
    ]
  }
}
