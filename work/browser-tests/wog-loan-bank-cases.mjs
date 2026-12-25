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
    const bank = page().getByRole('button', { name: 'Loan bank' })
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
    const resource = page().getByRole('combobox', { name: 'Resource' })
    const amount = page().getByRole('spinbutton', { name: 'Amount' })
    assert.equal(await resource.textContent(), 'Wood')
    await amount.fill('5')
    await page().getByRole('button', { name: 'Borrow' }).tap()
    await wait(() => goonkMobileState.loanBank?.loan?.balance === 6)
    assert.equal((await state()).resources[0], before + 5)
    await command(115, 0, 5)
    await page().getByRole('button', { name: 'Market', exact: true }).tap()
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
    await amount.waitFor()
    assert.equal(await amount.count(), 1)
    report.scenarios.push({ principal: 5, repaid: 6, fullRepaymentDay: 2 })
    await page().close()
  }
}
