import assert from 'node:assert/strict'
import { expect } from '../../tests/quality/node_modules/playwright/test.mjs'

import type { Page } from 'playwright'

import type { CityRankingsState } from './qualify-city-scene-actions.types.mts'
import type {
  ScreenCapture,
  ScreenCaptures,
  ScreenCommandBoundary,
} from './qualify-screen-capture.types.mts'

function rankingsState(): CityRankingsState {
  const players = Array.from({ length: 2 }, (_unused, color) => ({
    color,
    hero: `Hero ${color + 1}`,
    creature: ['Pikeman', 'Archer'][color],
    personality: 'Explorer',
    primarySkills: [color + 1, 2, 3, 4],
  }))
  const rows = ['Towns', 'Heroes', 'Gold'].map((label) => ({
    label,
    ranks: Object.fromEntries(players.map(({ color }) => [color, color + 1])),
  }))
  return {
    mode: 'dialog',
    dialogKind: 'thieves-guild',
    thievesGuild: { players, rows },
  }
}
const mageGuild = {
  town: 1,
  levels: 5,
  built: 3,
  spells: [
    {
      id: 15,
      level: 1,
      name: 'Magic Arrow',
      description: 'Deals damage to an enemy creature.',
      x: 0,
      y: 0,
    },
    {
      id: 16,
      level: 2,
      name: 'Ice Bolt',
      description: 'Deals cold damage to an enemy creature.',
      x: 0,
      y: 0,
    },
  ],
}
const weekFinal = {
  mode: 'map',
  sessionState: 6,
  turn: true,
  day: 28,
  heroName: 'Christian',
  heroId: 13,
  resources: [10, 11, 12, 13, 14, 15, 3000, 20],
}

export function cityState(
  scope: string,
):
  | CityRankingsState
  | { mode: string; mageGuild: typeof mageGuild }
  | typeof weekFinal {
  if (scope === 'rankings-two') return rankingsState()
  if (scope === 'mage-open-shelves') return { mode: 'mage-guild', mageGuild }
  assert.equal(scope, 'calendar-rollover')
  return weekFinal
}

async function observeRankings(
  page: Page,
  capture: ScreenCapture,
): Promise<ScreenCaptures> {
  const table = page.getByRole('table')
  await expect(table.getByRole('columnheader')).toHaveCount(3)
  await expect(table.getByRole('row')).toHaveCount(4)
  await expect(table.getByRole('row').nth(1).getByRole('cell')).toHaveText([
    '1',
    '2',
  ])
  return { 'rankings-two': await capture() }
}

async function observeMage(
  page: Page,
  locale: string,
  capture: ScreenCapture,
): Promise<ScreenCaptures> {
  const french = locale === 'fr'
  const selector = page.getByRole('combobox', {
    name: french ? 'Niveau de magie' : 'Spell level',
  })
  const magic = page.getByRole('button', {
    name: /Magic Arrow|Flèche magique/i,
  })
  const ice = page.getByRole('button', { name: /Ice Bolt|Éclair de glace/i })
  await expect(magic).toHaveAttribute('aria-pressed', 'true')
  await expect(ice).toHaveCount(0)
  const levelOne = await capture()
  await selector.press('Enter')
  await page
    .getByRole('option', { name: french ? 'Niveau 2' : 'Level 2', exact: true })
    .click()
  await expect(ice).toHaveAttribute('aria-pressed', 'true')
  await expect(
    page.getByRole('heading', { name: /Ice Bolt|Éclair de glace/i }),
  ).toBeVisible()
  await expect(magic).toHaveCount(0)
  return { 'mage-level-one': levelOne, 'mage-level-two': await capture() }
}

async function observeCalendar(
  page: Page,
  locale: string,
  boundary: ScreenCommandBoundary<number>,
  capture: ScreenCapture,
): Promise<ScreenCaptures> {
  const french = locale === 'fr'
  const previous = page.getByRole('button', {
    name: french
      ? 'Jour 7 · Semaine 4 · Mois 1. Recrues dans 1 jour'
      : 'Day 7 · Week 4 · Month 1. Recruits in 1 day',
  })
  const next = page.getByRole('button', {
    name: french
      ? 'Jour 1 · Semaine 1 · Mois 2. Recrues dans 7 jours'
      : 'Day 1 · Week 1 · Month 2. Recruits in 7 days',
  })
  await expect(previous).toBeVisible()
  await expect(next).toHaveCount(0)
  const before = await capture()
  await page.getByRole('button', { name: /^(Fin tour|End turn)$/ }).click()
  await expect.poll(() => boundary.commands).toEqual([3])
  await expect(previous).toBeVisible()
  boundary.acknowledge.resolve()
  await expect(next).toBeVisible()
  await expect(previous).toHaveCount(0)
  await expect(next).toHaveAttribute(
    'title',
    french
      ? 'Jour 29 de la partie. Jour 1 · Semaine 1 · Mois 2. Recrues dans 7 jours.'
      : 'Game day 29. Day 1 · Week 1 · Month 2. Recruits in 7 days.',
  )
  return { 'calendar-day-28': before, 'calendar-day-29': await capture() }
}

export function observeCityState(
  scope: string,
  page: Page,
  locale: string,
  boundary: ScreenCommandBoundary<number>,
  capture: ScreenCapture,
): Promise<ScreenCaptures> {
  if (scope === 'rankings-two') return observeRankings(page, capture)
  if (scope === 'mage-open-shelves') return observeMage(page, locale, capture)
  assert.equal(scope, 'calendar-rollover')
  return observeCalendar(page, locale, boundary, capture)
}
