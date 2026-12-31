import assert from 'node:assert/strict'

import type {
  CartScenario,
  AdventureFrame,
} from './wog-cart-movement-cases.types.mjs'

declare const goonkMobileState: AdventureFrame

export async function testCartMovement({
  boot,
  state,
  approachEnemy,
  wait,
  page,
  report,
}: CartScenario): Promise<void> {
  const movementCosts: number[] = []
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
  if (movementCosts[0] === undefined || movementCosts[1] === undefined) {
    throw new Error('Missing travel cost')
  }

  assert.equal(movementCosts[0] - movementCosts[1], 10)
  report.scenarios.push({ movementCosts, landStepBonus: 10 })
}
