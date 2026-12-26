import assert from 'node:assert/strict'
import { expect } from '../../tests/quality/node_modules/playwright/test.mjs'
import { chooseAction, closePanel } from './native-journey.mjs'
import { placeHero, placeTown, troops } from './native-services-map.mjs'
import {
  armyOf,
  gold,
  playServices,
  spent,
  wood,
} from './native-services-steps.mjs'

const recruited = 3
const pikemanPrice = 60
const borrowed = 500
const repaid = 650

async function openTown(journey) {
  await chooseAction(journey, 'Towns')
  return journey.engine.untilMode('town')
}

async function recruitPikemen(journey) {
  const { page, engine } = journey
  await chooseAction(journey, 'Recruitment hall')
  const before = await engine.untilMode('fort')
  const pikeman = page.getByRole('button', { name: /^Pikeman/u })

  await expect(pikeman).toHaveAttribute(
    'aria-description',
    'Pikeman, form I, unlocked',
  )
  await pikeman.tap()
  await page
    .getByRole('spinbutton', { name: 'Recruit quantity' })
    .fill(String(recruited))
  await page
    .getByRole('button', { name: `Recruit ${recruited}`, exact: true })
    .tap()
  const after = await engine.until(
    (state) => spent(before, state, gold) > 0,
    'The town charges the pikemen',
  )
  assert.equal(spent(before, after, gold), recruited * pikemanPrice)
  await engine.until(
    (state) =>
      armyOf(state, 'Garnison').some(
        ([name, count]) => name === 'Pikeman' && count === recruited,
      ),
    'The paid pikemen join the garrison',
  )
}

async function recruitEverything(journey) {
  const { page, engine } = journey
  const before = engine.current()
  const recruitAll = page.getByRole('button', { name: /^Recruit all/u })
  await recruitAll.tap()
  const sheet = page.getByRole('dialog', { name: 'Recruit all creatures' })
  await sheet.getByRole('button', { name: 'Cancel' }).tap()
  await sheet.waitFor({ state: 'hidden' })
  assert.deepEqual(engine.current().resources, before.resources)
  await recruitAll.tap()
  await sheet.getByRole('button', { name: 'Recruit all', exact: true }).tap()
  const after = await engine.until(
    ({ fortFamilies }) => fortFamilies.every(({ count }) => count === 0),
    'The whole stock is recruited',
  )
  assert(spent(before, after, gold) > 0, 'The whole stock is paid')
  const summary = page.getByRole('dialog', { name: 'Recruited creatures' })
  await summary.getByRole('button', { name: 'Back', exact: true }).tap()
  await summary.waitFor({ state: 'hidden' })
  await closePanel(journey, 'town')
}

async function hireHero(journey) {
  const { page, engine } = journey
  await chooseAction(journey, 'Recruit heroes')
  const before = await engine.until(
    ({ dialogKind }) => dialogKind === 'tavern',
    'The tavern opens',
  )
  const [candidate] = Object.values(before.tavernHeroes)
  await page.getByRole('button', { name: `Recruit ${candidate.name}` }).tap()
  const after = await engine.until(
    ({ heroes }) => heroes?.some(({ name }) => name === candidate.name),
    'The hired hero joins the player',
  )
  assert.equal(spent(before, after, gold), 2500)
  assert.equal(after.heroes.length, before.heroes.length + 1)
}

async function tradeGold(journey) {
  const { page, engine } = journey
  await chooseAction(journey, 'Marketplace')
  const before = await engine.untilMode('market')
  const [, , price, received] = before.marketQuotes.find(
    ([give, receive]) => give === gold && receive === wood,
  )
  const trade = page.getByRole('button', { name: 'Exchange', exact: true })
  await expect(trade).toBeDisabled()
  await page
    .getByRole('region', { name: 'You give' })
    .getByRole('button', { name: /^Gold/u })
    .tap()
  await page
    .getByRole('region', { name: 'You receive' })
    .getByRole('button', { name: /^Wood/u })
    .tap()
  await trade.tap()
  const after = await engine.until(
    (state) => spent(before, state, gold) !== 0,
    'The market takes the gold',
  )
  assert.equal(spent(before, after, gold), price)
  assert.equal(spent(after, before, wood), received)
}

async function borrowGold(journey) {
  const { page, engine } = journey
  await page.getByRole('button', { name: 'Loan bank' }).tap()
  await page.getByRole('combobox', { name: 'Resource' }).tap()
  await page.getByRole('option', { name: 'Gold' }).tap()
  const before = engine.current()
  await page.getByRole('spinbutton', { name: 'Amount' }).fill(String(borrowed))
  await page.getByRole('button', { name: 'Borrow' }).tap()
  const after = await engine.until(
    ({ loanBank }) => loanBank?.loan?.balance > 0,
    'The bank records the loan',
  )
  assert.equal(spent(after, before, gold), borrowed)
  assert.equal(after.loanBank.loan.balance, repaid)
  await closePanel(journey, 'town')
}

await playServices(
  {
    name: '000 - Town purchases',
    option: 'Loan bank',
    viewport: { width: 390, height: 844 },
    objects: [
      placeHero('christian', [8, 11], { army: troops(['pikeman', 20]) }),
      placeTown([
        'villageHall',
        'tavern',
        'fort',
        'dwellingLvl1',
        'dwellingLvl2',
        'marketplace',
      ]),
    ],
  },
  async (journey) => {
    await openTown(journey)
    await recruitPikemen(journey)
    await recruitEverything(journey)
    await hireHero(journey)
    await tradeGold(journey)
    await borrowGold(journey)
    console.log(
      'PASS town purchases: paid troops, whole stock, hired hero, trade and loan',
    )
  },
)
