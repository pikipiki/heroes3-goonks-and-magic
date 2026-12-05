import assert from 'node:assert/strict'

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

const weeklyRecruits = Array.from({ length: 7 }, (_unused, tier) => ({
  count: 10 + tier,
  growth: 7 + tier,
  forms: [
    { id: tier, name: 'Creatures of tier ' + (tier + 1), built: true },
    {
      id: tier + 10,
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

export const townServiceScreenCases = [
  ['thieves-rankings', thievesGuild],
  ['thieves-profiles', thievesGuild, '[data-guild-view=intelligence]'],
  ['thieves-radar', thievesGuild, '[data-guild-view=radar]'],
  ['weekly-roster-map', { ...town, mode: 'map' }, '.mobile-calendar'],
  ['weekly-roster-town', town, '.mobile-calendar'],
]

export async function assertTownServiceScreen(page, screen) {
  if (screen.startsWith('thieves-')) {
    const tabs = page.locator(
      '.town-service[data-kind=thieves-guild] .guild-view-tabs',
    )
    const activeTabs = {
      'thieves-rankings': 'rankings',
      'thieves-profiles': 'intelligence',
      'thieves-radar': 'radar',
    }
    assert.equal(
      await tabs
        .locator('[aria-selected=true]')
        .getAttribute('data-guild-view'),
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
  }
  if (screen.startsWith('weekly-roster-')) {
    assert(
      await page.locator('.weekly-roster table').isVisible(),
      'The calendar opens the weekly roster',
    )
  }
}
