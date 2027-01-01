import { orderCodes } from '../../src/browser/engine/order-codes.mts'
import assert from 'node:assert/strict'
import type { SiegeFrame, SiegeScenario } from './wog-town-cases.types.mts'

declare const goonkMobileState: SiegeFrame

export async function testFireballCatapult({
  boot,
  sheet,
  state,
  approachEnemy,
  command,
  wait,
  page,
  report,
}: SiegeScenario): Promise<void> {
  await boot({
    enabled: false,
    adventureFixture: 'fireball-catapult',
    adventureChoices: [
      [0, 0],
      [34, 0],
      [36, 1],
    ],
    enemyType: 'core:archer',
    enemyCount: 160,
  })
  const hero = await sheet()
  await command(orderCodes.closeHero)
  await wait(() => goonkMobileState.mode === 'map')
  await approachEnemy()
  await wait(() => goonkMobileState.mode === 'battle')
  await command(orderCodes.endBattleOpening)
  await wait(() => goonkMobileState.battleUnits?.some((unit) => unit.enemy))
  const opening = await state()
  const catapult = opening.battleUnits.find(
    (unit) => !unit.enemy && unit.key === 'core:catapult',
  )
  assert.equal(catapult?.count, 1)
  if (catapult === undefined) {
    throw new Error('Missing catapult')
  }

  assert.equal(catapult.remainingShots, 8)
  assert.equal(catapult.maximumHealth, 950 + hero.level * 50)

  for (let turn = 0; turn < 3; turn++) {
    await wait(() => goonkMobileState.canAct && goonkMobileState.activeUnit)
    const active = (await state()).activeUnit
    if (active.key === 'core:catapult') break

    await command(orderCodes.defendInBattle)
    await wait(
      (previous) =>
        !goonkMobileState.canAct ||
        goonkMobileState.activeUnit?.stackId !== previous,
      active.stackId,
    )
  }

  await wait(
    () =>
      goonkMobileState.canAct &&
      goonkMobileState.activeUnit?.key === 'core:catapult',
  )
  const target = (await state()).battleUnits.find(
    (unit) => unit.enemy && unit.canShootAt,
  )
  assert(target)
  if (target.occupied[0] === undefined) {
    throw new Error('Missing target position')
  }

  await command(orderCodes.aimSpell, 4, target.occupied[0])
  await wait(() =>
    goonkMobileState.battleUnits?.some(
      (unit) => unit.key === 'core:catapult' && unit.remainingShots === 7,
    ),
  )
  report.scenarios.push({ catapult, shotsAfter: 7 })
  await page().close()
}
