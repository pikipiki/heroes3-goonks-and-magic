import assert from 'node:assert/strict'

export async function testCartMovement({
  boot,
  state,
  approachEnemy,
  wait,
  page,
  report,
}) {
  const movementCosts = []
  for (const value of [0, 1]) {
    await boot({
      enabled: false,
      adventureFixture: 'cart-travel',
      adventureChoices: [[34, value]],
    })
    const before = (await state()).movement
    await approachEnemy()
    await wait(
      (previous) =>
        goonkMobileState.mode === 'map' &&
        !goonkMobileState.heroMoving &&
        !goonkMobileState.hasPath &&
        goonkMobileState.movement < previous,
      before,
    )
    movementCosts.push(before - (await state()).movement)
    await page().close()
  }
  assert.equal(movementCosts[0] - movementCosts[1], 10)
  report.scenarios.push({ movementCosts, landStepBonus: 10 })
}
