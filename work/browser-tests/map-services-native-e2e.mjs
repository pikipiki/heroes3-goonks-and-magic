import assert from 'node:assert/strict'
import { expect } from '../../tests/quality/node_modules/playwright/test.mjs'
import { closePanel } from './native-journey.mjs'
import { place, placeHero, placeTown, troops } from './native-services-map.mjs'
import {
  armyOf,
  gold,
  playServices,
  spent,
  walkTo,
  wood,
} from './native-services-steps.mjs'

const boatPrice = { gold: 1000, wood: 10 }
const marksmenPrice = 120
const harbour = Array.from({ length: 56 }, (_unused, index) => [
  1 + (index % 14),
  16 + Math.floor(index / 14),
])

async function applyCheat({ page, engine }, name) {
  const before = engine.current()
  await page.getByRole('button', { name: 'Game menu' }).tap()
  const menu = page.getByRole('dialog', { name: /Cheat codes|Heroes Goonk/u })
  await menu.getByRole('button', { name: 'Cheat codes' }).tap()
  await menu.getByRole('button', { name: `Apply : ${name}` }).tap()
  const after = await engine.until(
    (state) => spent(before, state, gold) < 0,
    'The cheat code fills the treasury',
  )
  assert.equal(spent(after, before, gold), 100_000)
  await menu.getByRole('button', { name: 'Close', exact: true }).tap()
  await engine.untilMode('map')
}

const sawmill = ({ offers }) => offers.find(({ name }) => name === 'Sawmill')

async function enhanceMine({ page, engine }) {
  await page.getByRole('button', { name: 'Mithril', exact: true }).tap()
  const panel = page.getByRole('dialog', { name: 'Mithril' })
  const { mithril } = await engine.until(
    (state) => state.mithril?.offers?.length > 0,
    'The offers are published',
  )
  const offer = sawmill(mithril)
  assert.equal(offer.active, false)
  await panel
    .getByRole('article')
    .filter({ has: page.getByRole('heading', { name: /^Sawmill/u }) })
    .getByRole('button', { name: `Enhance · ${offer.cost} Mithril` })
    .tap()
  const after = await engine.until(
    (state) => state.mithril && sawmill(state.mithril)?.active,
    'The mithril enhances the sawmill',
  )
  assert.equal(after.mithril.amount, mithril.amount - offer.cost)
  assert.equal(sawmill(after.mithril).dailyIncome, offer.dailyIncome * 2)
  await panel.getByText('7 days remaining').waitFor()
  await panel.getByRole('button', { name: 'Close' }).tap()
  await panel.waitFor({ state: 'hidden' })
}

async function upgradeAtHillFort(journey) {
  const { page, engine } = journey
  await walkTo(journey, { right: 2, down: 0 })
  const fort = page.getByRole('dialog', { name: 'Hill Fort' })
  const upgrade = fort.getByRole('button', { name: 'Upgrade', exact: true })
  await expect(upgrade).toBeDisabled()
  const before = engine.current()
  const griffins = fort.getByRole('checkbox', { name: 'Griffin' })
  await griffins.check()
  await fort.getByText('Not enough resources').waitFor()
  await expect(upgrade).toBeDisabled()
  await griffins.uncheck()
  await fort.getByRole('checkbox', { name: 'Archer' }).check()
  await upgrade.tap()
  await fort.getByRole('button', { name: 'Cancel' }).tap()
  assert.deepEqual(engine.current().resources, before.resources)
  await upgrade.tap()
  await fort.getByRole('button', { name: 'Confirm', exact: true }).tap()
  const after = await engine.until(
    (state) => armyOf(state, 'Christian').some(([name]) => name === 'Marksman'),
    'The archers become marksmen',
  )
  assert.deepEqual(armyOf(after, 'Christian'), [
    ['Pikeman', 20],
    ['Marksman', 10],
    ['Griffin', 9000],
  ])
  assert.equal(spent(before, after, gold), marksmenPrice)
  await fort.getByRole('button', { name: 'Close' }).tap()
  await engine.untilMode('map')
}

const visitShipyard = async (journey, offset) => {
  await walkTo(journey, offset)
  return journey.engine.until(
    ({ dialogKind }) => dialogKind === 'shipyard',
    'The shipyard opens',
  )
}

async function buildBoat(journey) {
  const { page, engine } = journey
  const { resources } = await visitShipyard(journey, { right: -2, down: 3 })
  await closePanel(journey, 'map')
  await walkTo(journey, { right: 0, down: -1 })
  await engine.until(
    ({ hasPath, heroMoving }) => !hasPath && !heroMoving,
    'The hero leaves the shipyard',
  )
  const before = await visitShipyard(journey, { right: 0, down: 1 })
  assert.deepEqual(before.resources, resources)
  await page.getByRole('button', { name: 'Build boat' }).tap()
  const after = await engine.until(
    ({ mode, resources }) =>
      mode === 'map' && resources[gold] < before.resources[gold],
    'The shipyard sells the boat',
  )
  assert.equal(spent(before, after, gold), boatPrice.gold)
  assert.equal(spent(before, after, wood), boatPrice.wood)
  await walkTo(journey, { right: -2, down: 1 })
  await engine.until(
    ({ heroes }) => heroes?.[0].movement === 0,
    'The hero spends the day boarding the boat',
  )
}

await playServices(
  {
    name: '000 - Map services',
    option: 'Mithril enhancements',
    viewport: { width: 844, height: 390 },
    water: harbour,
    objects: [
      placeHero('christian', [8, 12], {
        army: troops(['pikeman', 20], ['archer', 10], ['griffin', 9000]),
      }),
      placeTown(['villageHall', 'tavern', 'fort']),
      place(
        'hillFort',
        'core:object',
        [10, 12],
        {},
        {
          animation: 'AVXhilg0.def',
        },
      ),
      place(
        'shipyard',
        'core:object',
        [9, 15],
        {},
        {
          animation: 'AVXshyd0.def',
          mask: ['BAB'],
        },
      ),
      place(
        'mine',
        'core:sawmill',
        [14, 9],
        { owner: 'red' },
        {
          animation: 'AVMsawl0.def',
        },
      ),
    ],
  },
  async (journey) => {
    await applyCheat(journey, 'Gold and resources')
    await enhanceMine(journey)
    await upgradeAtHillFort(journey)
    await buildBoat(journey)
    console.log(
      'PASS map services: mithril purchase, hill fort upgrade and paid boat',
    )
  },
)
