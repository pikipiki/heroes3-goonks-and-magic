import assert from 'node:assert/strict'

export async function checkPurchasedMachineLevels({
  page,
  wait,
  openForge,
  machine,
}) {
  const forge = page.getByRole('dialog', { name: /^(?:Blacksmith|Forgeron)$/u })
  const buy = forge.getByRole('button', {
    name: /^(?:Upgrade to level|Passer au niveau) \d+$/u,
  })
  for (const [level, remaining] of [
    [2, 3],
    [3, 2],
    [4, 1],
  ]) {
    const price = level * machine.priceStep
    await openForge()
    const { blacksmith, resources } = await page.evaluate(
      () => goonkMobileState,
    )
    assert.equal(blacksmith.upgrade?.level, level)
    assert.equal(blacksmith.upgrade.remaining, remaining)
    assert.equal(blacksmith.cost, price)
    assert.equal(blacksmith.canBuy, true)
    const { currentStats, nextStats } = blacksmith.upgrade
    assert(nextStats.baseHealth > currentStats.baseHealth)
    const values = await forge.getByRole('definition').allTextContents()
    assert.equal(
      values[0],
      `${currentStats.baseHealth} → ${nextStats.baseHealth}`,
    )
    assert.equal(values.length, 2)
    await buy.tap()
    await page.waitForFunction(
      (gold) =>
        goonkMobileState.mode === 'town' &&
        goonkMobileState.resources[6] === gold,
      resources[6] - price,
    )
  }
  await openForge()
  const { upgrade, canBuy } = await page.evaluate(
    () => goonkMobileState.blacksmith,
  )
  assert.equal(upgrade.level, 5)
  assert.equal(upgrade.remaining, 0)
  assert.equal(upgrade.currentStats.baseHealth, machine.levelFourHealth)
  assert.equal(canBuy, false)
  assert.equal(await buy.isDisabled(), true)
  await forge.getByRole('button', { name: /^(?:Close|Fermer)$/u }).tap()
  await wait(() => goonkMobileState.mode === 'town')
  console.log(
    'PASS purchased levels consume gold and share a daily town quota',
    machine.name,
  )
  return upgrade.currentStats
}
