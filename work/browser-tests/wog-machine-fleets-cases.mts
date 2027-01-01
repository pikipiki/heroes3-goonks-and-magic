import { orderCodes } from '../../src/browser/engine/order-codes.mts'
import assert from 'node:assert/strict'
import type { FleetFrame, FleetScenario } from './wog-machine-cases.types.mts'

declare const goonkMobileState: FleetFrame

export async function testMachineFleets({
  boot,
  sheet,
  state,
  command,
  wait,
  approachEnemy,
  page,
  report,
}: FleetScenario): Promise<void> {
  await boot({
    enabled: false,
    inTown: true,
    adventureFixture: 'machine-fleets',
    adventureChoices: [
      [34, 0],
      [36, 0],
      [49, 1],
    ],
    artifactLanguage: 'en',
    enemyType: 'core:archer',
    enemyCount: 60,
  })
  await command(orderCodes.openTown, 0)
  await wait(() => goonkMobileState.mode === 'town')
  const startingGold = (await state()).resources[6]

  for (const owned of [0, 1, 2]) {
    await command(orderCodes.openBuilding, 16)
    await wait(() => goonkMobileState.dialogKind === 'blacksmith')
    const { blacksmith } = await state()
    assert.equal(blacksmith.cost, 1500)
    assert.equal(blacksmith.fleet.owned, owned)
    assert.equal(blacksmith.fleet.stock, 2 - owned)
    assert.equal(blacksmith.canBuy, owned < 2)
    if (owned < 2) {
      await page()
        .getByRole('button', {
          name: /^(?:Buy one unit|Acheter un exemplaire)$/u,
        })
        .tap()
    } else await command(orderCodes.cancel)

    await wait(() => goonkMobileState.mode === 'town')
  }

  assert.equal((await state()).resources[6], startingGold - 3000)
  await command(orderCodes.cancel)
  await wait(() => goonkMobileState.mode === 'map')

  const hero = await sheet()
  assert.equal(
    hero.warMachines.find((machine) => machine.name === 'Ballista')?.count,
    2,
  )
  await command(orderCodes.closeHero)
  await wait(() => goonkMobileState.mode === 'map')
  await approachEnemy(3)
  await wait(() => goonkMobileState.mode === 'battle')
  await command(orderCodes.endBattleOpening)
  await wait(() => goonkMobileState.battleUnits?.some((unit) => unit.enemy))
  const ballistas = (await state()).battleUnits.find(
    (unit) => !unit.enemy && unit.key === 'core:ballista',
  )
  assert.equal(ballistas?.count, 2)
  if (ballistas === undefined) {
    throw new Error('Missing ballistas')
  }

  report.scenarios.push({
    boughtBallistas: 2,
    totalGoldPaid: 3000,
    combatCount: ballistas.count,
    townStockExhausted: true,
  })
  await page().close()
}

export async function testMachineFactory({
  boot,
  sheet,
  state,
  command,
  wait,
  approachEnemy,
  page,
  report,
}: FleetScenario): Promise<void> {
  await boot({
    enabled: false,
    adventureFixture: 'machine-fleets-factory',
    adventureChoices: [
      [34, 0],
      [36, 0],
      [49, 1],
    ],
    artifactLanguage: 'en',
  })
  const startingGold = (await state()).resources[6]
  await approachEnemy(2)
  await wait(
    () => ['dialog', 'recruit'].includes(goonkMobileState.mode),
    null,
    12000,
  ).catch(async (error: unknown) => {
    const snapshot = await state()
    const { mode, heroName, hasPath, heroMoving, mapOverview } = snapshot
    throw new Error(
      JSON.stringify({
        mode,
        heroName,
        hasPath,
        heroMoving,
        overview: mapOverview,
      }),
      { cause: error },
    )
  })
  if ((await state()).mode === 'dialog')
    await page().locator('[data-dialog-confirm]').tap()

  await wait(() => goonkMobileState.mode === 'recruit')
  const offer = await state()
  assert.equal(offer.recruitUnit.key, 'core:ballista')
  assert.equal(offer.recruitMaximum, 2)
  await command(orderCodes.setRecruitAmount, 2)
  await wait(() => goonkMobileState.recruitAmount === 2)
  await command(orderCodes.confirmRecruitment)
  await wait(
    (expected) => goonkMobileState.resources[6] === expected,
    startingGold - 3000,
    12000,
  )
  if ((await state()).mode === 'recruit')
    await command(orderCodes.closeRecruitment)

  await wait(() => goonkMobileState.mode === 'map')
  assert.equal((await state()).resources[6], startingGold - 3000)
  const hero = await sheet()
  assert.equal(
    hero.warMachines.find((machine) => machine.name === 'Ballista')?.count,
    2,
  )
  report.scenarios.push({
    factoryBallistasBoughtTogether: 2,
    totalGoldPaid: 3000,
  })
  await page().close()
}
