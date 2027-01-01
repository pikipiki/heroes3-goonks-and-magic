import { orderCodes } from '../../src/browser/engine/order-codes.mts'
import assert from 'node:assert/strict'
import type { BankScenario, TownProjection } from './wog-town-cases.types.mts'

declare const goonkMobileState: TownProjection

export async function testLoanBank({
  boot,
  state,
  command,
  wait,
  page,
  report,
}: BankScenario): Promise<void> {
  const market = async () => {
    await command(orderCodes.openTown, 0)
    await wait(() => goonkMobileState.mode === 'town')
    await command(orderCodes.openBuilding, 14)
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
    if (before === undefined) {
      throw new Error('Missing wood stock')
    }

    const bankState = (await state()).loanBank
    if (bankState === undefined) {
      throw new Error('Missing bank')
    }

    const wood = bankState.offers.find((offer) => offer.resource === 0)
    if (wood === undefined) {
      throw new Error('Missing wood offer')
    }

    assert.equal(wood.limit, 5)
    await bank.tap()
    const resource = page().getByRole('combobox', { name: 'Resource' })
    const amount = page().getByRole('spinbutton', { name: 'Amount' })
    assert.equal(await resource.textContent(), 'Wood')
    await amount.fill('5')
    await page().getByRole('button', { name: 'Borrow' }).tap()
    await wait(() => goonkMobileState.loanBank?.loan?.balance === 6)
    assert.equal((await state()).resources[0], before + 5)
    await command(orderCodes.borrowResources, 0, 5)
    await page().getByRole('button', { name: 'Market', exact: true }).tap()
    assert.equal((await state()).resources[0], before + 5)
    await command(orderCodes.closeMarket)
    await wait(() => goonkMobileState.mode === 'town')
    await command(orderCodes.cancel)
    await wait(() => goonkMobileState.mode === 'map')
    await command(orderCodes.endTurn)
    await wait(
      () =>
        goonkMobileState.mode === 'map' &&
        goonkMobileState.day === 2 &&
        goonkMobileState.turn,
    )
    await market()
    const repayment = (await state()).loanBank
    if (repayment === undefined) {
      throw new Error('Missing repayment')
    }

    assert.equal(repayment.loan.balance, 0)
    assert.equal((await state()).resources[0], before - 1)
    await bank.tap()
    await amount.waitFor()
    assert.equal(await amount.count(), 1)
    report.scenarios.push({ principal: 5, repaid: 6, fullRepaymentDay: 2 })
    await page().close()
  }
}
