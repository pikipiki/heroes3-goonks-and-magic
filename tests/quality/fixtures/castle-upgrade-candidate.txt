import { required } from '../../src/browser/required-value.mts'
import { orderCodes } from '../../src/browser/engine/order-codes.mts'
import assert from 'node:assert/strict'

import type {
  CastleBuilding,
  CastleProjection,
  CastleScenario,
} from './wog-town-cases.types.mts'

declare const goonkMobileState: CastleProjection

function improvement(
  building: CastleBuilding,
): NonNullable<CastleBuilding['improvement']> {
  return required(building.improvement, 'building improvement')
}

export async function testCastleUpgrades({
  boot,
  command,
  wait,
  state,
  page,
  report,
}: CastleScenario): Promise<void> {
  const town = async (): Promise<void> => {
    await command(orderCodes.openTown, 0)
    await wait(() => goonkMobileState.mode === 'town')
  }

  const building = async (buildingId: number) =>
    required(
      (await state()).buildings.find((item) => item.id === buildingId),
      'building',
    )

  await boot({
    enabled: false,
    inTown: true,
    adventureFixture: 'castle-upgrades',
  })
  await town()
  assert.equal((await building(12)).improvement, undefined)
  assert.equal((await building(37)).improvement, undefined)
  await page().close()

  await boot({
    enabled: false,
    inTown: true,
    adventureFixture: 'castle-upgrades',
    adventureChoices: [[46, 1]],
  })
  await town()
  const hall = await building(12)
  const dwelling = await building(37)
  assert.equal(improvement(hall).cost[6], 5000)
  assert.equal(improvement(hall).amount, 1000)
  assert.equal(improvement(dwelling).amount, 7)
  const before = (await state()).resources[6]
  await command(orderCodes.showWeeklyRecruits, 1)
  await wait(() => goonkMobileState.weeklyRecruitsReady)
  const growthBefore = (await state()).towns[0].weeklyRecruits[0].growth

  await command(orderCodes.improveBuilding, 12)
  await wait(
    () =>
      goonkMobileState.buildings?.find((item) => item.id === 12)?.improvement
        ?.current === 1000,
  )
  const after = (await state()).resources[6]
  assert.equal(after, before - 5000)
  assert.equal(improvement(await building(37)).availableToday, false)
  await command(orderCodes.improveBuilding, 37)
  assert.equal(improvement(await building(37)).current, 0)

  await command(orderCodes.cancel)
  await wait(() => goonkMobileState.mode === 'map')
  await command(orderCodes.endTurn)
  await wait(
    () =>
      goonkMobileState.mode === 'map' &&
      goonkMobileState.day === 2 &&
      goonkMobileState.turn,
  )
  assert.equal((await state()).resources[6], after + 3000)
  await town()
  await command(orderCodes.improveBuilding, 37)
  await wait(
    () =>
      goonkMobileState.buildings?.find((item) => item.id === 37)?.improvement
        ?.current === 7,
  )
  await command(orderCodes.showWeeklyRecruits, 1)
  await wait(() => goonkMobileState.weeklyRecruitsReady)
  assert.equal(
    (await state()).towns[0].weeklyRecruits[0].growth,
    growthBefore + 7,
  )
  report.scenarios.push({ townIncomeIncrease: 1000, dwellingGrowthIncrease: 7 })
  await page().close()
}
