import assert from 'node:assert/strict'

export async function testLoanBank({
  boot,
  state,
  command,
  wait,
  page,
  report,
}) {
  const market = async () => {
    await command(5, 0)
    await wait(() => goonkMobileState.mode === 'town')
    await command(39, 14)
    await wait(() => goonkMobileState.mode === 'market')
  }
  for (const enabled of [0, 1]) {
    await boot({
      enabled: false,
      inTown: true,
      adventureFixture: 'loan-bank',
      adventureChoices: [[45, enabled]],
      artifactLanguage: 'en',
    })
    await market()
    const bank = page().locator('[data-market="loan-bank"]')
    if (!enabled) {
      assert.equal((await state()).loanBank, undefined)
      assert.equal(await bank.count(), 0)
      await page().close()
      continue
    }

    const before = (await state()).resources[0]
    const wood = (await state()).loanBank.offers.find(
      (offer) => offer.resource === 0,
    )
    assert.equal(wood.limit, 5)
    await bank.tap()
    const form = page().locator('[data-loan-form]')
    assert.equal(await form.locator('select').inputValue(), '0')
    await form.getByRole('spinbutton', { name: 'Amount' }).fill('5')
    await form.locator('button[type="submit"]').tap()
    await wait(() => goonkMobileState.loanBank?.loan?.balance === 6)
    assert.equal((await state()).resources[0], before + 5)
    await command(115, 0, 5)
    await page().locator('[data-market="loan-back"]').tap()
    assert.equal((await state()).resources[0], before + 5)
    await command(74)
    await wait(() => goonkMobileState.mode === 'town')
    await command(0)
    await wait(() => goonkMobileState.mode === 'map')
    await command(3)
    await wait(
      () =>
        goonkMobileState.mode === 'map' &&
        goonkMobileState.day === 2 &&
        goonkMobileState.turn,
    )
    await market()
    assert.equal((await state()).loanBank.loan.balance, 0)
    assert.equal((await state()).resources[0], before - 1)
    await bank.tap()
    assert.equal(await form.count(), 1)
    report.scenarios.push({ principal: 5, repaid: 6, fullRepaymentDay: 2 })
    await page().close()
  }
}
