import assert from 'node:assert/strict'

import type { ScreenDefinition } from './material-screen-cases.types.mts'
import type { Page } from 'playwright'
import type {} from './material-matrix-globals.d.mts'

const players = Array.from({ length: 8 }, (_unused, color) => ({
  color,
  hero: color === 7 ? 'Solmyr' : 'Gardien de Maille Maille',
  creature: 'Dragon de diamant',
  personality: 'Explorer',
  heroPortrait: color,
  creatureId: 165,
  primarySkills: [12 + color, 23 + color, 34 + color, 45 + color],
}))

const rows = [
  'Towns',
  'Heroes',
  'Gold',
  'Wood and ore',
  'Rare resources',
  'Obelisks',
  'Artifacts',
  'Army strength',
  'Daily income',
].map((label) => ({
  label,
  ranks: Object.fromEntries(players.map(({ color }) => [color, color + 1])),
}))

const thievesGuild = {
  mode: 'dialog',
  dialogKind: 'thieves-guild',
  thievesGuild: { primaryIcons: [0, 1, 2, 3], players, rows },
}

const limitedIntelligence = {
  ...thievesGuild,
  thievesGuild: { ...thievesGuild.thievesGuild, rows: rows.slice(0, 2) },
}

const weeklyRecruits = Array.from({ length: 7 }, (_unused, tier) => ({
  count: 10 + tier,
  growth: 7 + tier,
  forms: [
    {
      id: tier,
      key: 'test:tier-' + tier,
      name: 'Creatures of tier ' + (tier + 1),
      built: true,
    },
    {
      id: tier + 10,
      key: 'test:upgraded-' + tier,
      name: 'Upgraded creatures ' + (tier + 1),
      built: tier < 3,
    },
  ],
}))

const town = {
  mode: 'town',
  townId: 1,
  armyTownId: 1,
  townName: 'Goonkbourg',
  weeklyRecruitsReady: true,
  towns: [{ id: 1, name: 'Goonkbourg', weeklyRecruits }],
  buildings: [],
}

const royalPikeman = { id: 20, name: 'Royal Pikeman', count: 40 }
const garrison = {
  id: 1,
  name: town.townName,
  slots: [royalPikeman, null, { id: 21, name: 'Archer', count: 1 }],
}
const visitingHero = {
  id: 2,
  name: 'Sylvia',
  slots: [{ ...royalPikeman, count: 11 }],
  needsLastStack: true,
}
const armyTown = {
  ...town,
  resources: [10, 11, 12, 13, 14, 15, 3000, 20],
  armies: [garrison, visitingHero],
}

export const townServiceScreenCases = [
  ['thieves-rankings', thievesGuild],
  ['thieves-profiles', thievesGuild, '#guild-tab-intelligence'],
  ['thieves-radar', thievesGuild, '#guild-tab-radar'],
  ['thieves-radar-limited', limitedIntelligence, '#guild-tab-radar'],
  ['weekly-roster-map', { ...town, mode: 'map' }, '.mobile-calendar'],
  ['weekly-roster-town', town, '.mobile-calendar'],
  ['town-army-garrison', { ...armyTown, armies: [garrison] }],
  ['town-army-visitor', armyTown],
  ['town-army-split', armyTown],
] satisfies ScreenDefinition[]

export async function showTownArmyScreen(
  page: Page,
  screen: string,
): Promise<void> {
  if (!screen.startsWith('town-army-')) return

  const command = page.locator('[data-ui=army]')
  await command.waitFor({ state: 'attached' })
  if (!(await command.isVisible())) {
    await page.locator('.mobile-nav > .ui-overflow-trigger').tap()
  }

  await command.tap()

  const panel = page.locator('.army-panel')
  await panel.waitFor({ state: 'visible' })
  if (screen === 'town-army-garrison') {
    assert(await panel.locator('.army-absent').isVisible())
  } else {
    assert.equal(await panel.locator('.army-troop').count(), 14)
  }

  if (screen === 'town-army-split') {
    const troop = panel.locator('[data-army="1"][data-slot="0"]')
    await troop.tap()
    const splitToggle = panel.locator('#army-split')
    await splitToggle.press('Space')
    assert.equal(await troop.getAttribute('aria-pressed'), 'true')
    assert(await splitToggle.isChecked())
    assert.equal(
      await panel
        .locator('.army-transfer-tools input[type=number]')
        .inputValue(),
      '20',
    )
  }
}

export async function assertTownServiceScreen(
  page: Page,
  screen: string,
): Promise<void> {
  if (screen.startsWith('thieves-')) {
    const tabs = page.locator(
      '.town-service[data-kind=thieves-guild] .guild-view-tabs',
    )
    const activeTabs: Record<string, string> = {
      'thieves-rankings': 'guild-tab-rankings',
      'thieves-profiles': 'guild-tab-intelligence',
      'thieves-radar': 'guild-tab-radar',
      'thieves-radar-limited': 'guild-tab-radar',
    }
    assert.equal(
      await tabs.getByRole('tab', { selected: true }).getAttribute('id'),
      activeTabs[screen],
      'The expected guild view is selected',
    )
    const tabHeights = await tabs
      .locator('[role=tab]')
      .evaluateAll((buttons) =>
        buttons.map((button) => button.getBoundingClientRect().height),
      )
    assert(
      tabHeights.length === 3 && tabHeights.every((height) => height >= 48),
      'All guild tabs provide a 48px touch target',
    )
    if (screen === 'thieves-radar') {
      await page.locator('.guild-radar-chart svg').waitFor({ state: 'visible' })
    }

    if (screen === 'thieves-radar-limited') {
      const chart = page.locator('.guild-radar-chart')
      const facts = page.locator('.guild-radar-known-facts li')
      assert.equal(await facts.count(), 2)
      assert.equal(await chart.isVisible(), false)
      if (process.env.UI_MATRIX_CAPTURE_SOURCE !== 'reference') {
        assert.equal(await chart.count(), 0)
      }
    }
  }

  if (screen.startsWith('weekly-roster-')) {
    assert(
      await page.locator('.weekly-roster table').isVisible(),
      'The calendar opens the weekly roster',
    )
  }
}

export async function assertTownServiceRemount(
  page: Page,
  screen: string,
  state: object,
): Promise<void> {
  const panel = page.locator('.town-service')
  const previousClose = await panel
    .getByRole('button', { name: /^(?:Close|Fermer)$/u })
    .elementHandle()
  await page.evaluate(() => {
    dispatchEvent(new CustomEvent('goonk-state', { detail: { mode: 'town' } }))
  })
  await panel.waitFor({ state: 'detached' })
  await previousClose.evaluate((button) => {
    if (!(button instanceof HTMLElement)) {
      throw new Error('Missing town service control')
    }

    const callsBefore = window.calls.length
    button.click()
    if (window.calls.length !== callsBefore)
      throw new Error('Removed service button sent an engine command')
  })
  await page.evaluate((current) => {
    dispatchEvent(new CustomEvent('goonk-state', { detail: current }))
  }, state)
  await panel.waitFor({ state: 'visible' })
  assert.equal(await panel.count(), 1)
  const heading = panel.locator('header h2')
  assert.equal(
    await panel.getAttribute('aria-labelledby'),
    await heading.getAttribute('id'),
  )
  await assertTownServiceScreen(page, screen)
}
