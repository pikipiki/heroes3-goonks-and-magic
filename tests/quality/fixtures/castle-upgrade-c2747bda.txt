import assert from 'node:assert/strict'

export async function testCastleUpgrades({
  boot,
  command,
  wait,
  state,
  page,
  report,
}) {
  const town = async () => {
    await command(5, 0)
    await wait(() => goonkMobileState.mode === 'town')
  }
  const building = async (buildingId) =>
    (await state()).buildings.find((item) => item.id === buildingId)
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
  assert.equal(hall.improvement.cost[6], 5000)
  assert.equal(hall.improvement.amount, 1000)
  assert.equal(dwelling.improvement.amount, 7)
  const before = (await state()).resources[6]
  await command(88, 1)
  await wait(() => goonkMobileState.weeklyRecruitsReady)
  const growthBefore = (await state()).towns[0].weeklyRecruits[0].growth

  await command(116, 12)
  await wait(
    () =>
      goonkMobileState.buildings?.find((item) => item.id === 12)?.improvement
        ?.current === 1000,
  )
  const after = (await state()).resources[6]
  assert.equal(after, before - 5000)
  assert.equal((await building(37)).improvement.availableToday, false)
  await command(116, 37)
  assert.equal((await building(37)).improvement.current, 0)

  await command(0)
  await wait(() => goonkMobileState.mode === 'map')
  await command(3)
  await wait(
    () =>
      goonkMobileState.mode === 'map' &&
      goonkMobileState.day === 2 &&
      goonkMobileState.turn,
  )
  assert.equal((await state()).resources[6], after + 3000)
  await town()
  await command(116, 37)
  await wait(
    () =>
      goonkMobileState.buildings?.find((item) => item.id === 37)?.improvement
        ?.current === 7,
  )
  await command(88, 1)
  await wait(() => goonkMobileState.weeklyRecruitsReady)
  assert.equal(
    (await state()).towns[0].weeklyRecruits[0].growth,
    growthBefore + 7,
  )
  report.scenarios.push({ townIncomeIncrease: 1000, dwellingGrowthIncrease: 7 })
  await page().close()
}
