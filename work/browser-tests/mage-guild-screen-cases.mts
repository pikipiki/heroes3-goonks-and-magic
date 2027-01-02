import assert from 'node:assert/strict'

import type { ScreenDefinition } from './material-screen-cases.types.mts'
import type { Page } from '../../tests/quality/node_modules/playwright/test.mjs'

const spell = {
  id: 15,
  level: 1,
  name: 'Magic Arrow',
  description: 'Deals damage to an enemy creature.',
  x: 100,
  y: 100,
}
const library = { town: 1, levels: 5, built: 3, spells: [spell] }
const invalidIconId = 9999

export const mageGuildScreenCases = [
  ['mage-guild-sealed-level', { mode: 'mage-guild', mageGuild: library }],
  [
    'mage-guild-research',
    { mode: 'mage-guild', mageGuild: { ...library, canResearch: true } },
  ],
  [
    'mage-guild-missing-icon',
    {
      mode: 'mage-guild',
      mageGuild: {
        ...library,
        spells: [{ ...spell, id: invalidIconId }],
      },
    },
  ],
] satisfies ScreenDefinition[]

export async function assertMageGuildScreen(
  page: Page,
  screen: string,
  language: string,
) {
  const guild = page.locator('.mobile-mage-guild')
  const french = language === 'fr'
  if (screen === 'mage-guild-sealed-level') {
    await guild.getByRole('combobox').press('Enter')
    await page
      .getByRole('option', { name: french ? 'Niveau 5' : 'Level 5' })
      .click()
    await guild
      .getByText(
        french
          ? 'Construis ce niveau de la guilde pour découvrir ses sorts.'
          : 'Build this guild level to discover its spells.',
        { exact: true },
      )
      .waitFor()
    assert.equal(await guild.locator('[data-guild-spell]').count(), 0)
    return
  }
  if (screen === 'mage-guild-research') {
    await guild
      .getByRole('button', {
        name: french ? 'Rechercher' : 'Research',
        exact: true,
      })
      .waitFor()
    assert.equal(
      await guild.locator('[data-guild-spell]').getAttribute('aria-pressed'),
      'true',
    )
    return
  }
  const button = guild.locator(`[data-guild-spell="${invalidIconId}"]`)
  await button.waitFor()
  await button.locator('img').waitFor({ state: 'hidden' })
  if (process.env.UI_MATRIX_CAPTURE_SOURCE !== 'reference') {
    assert.equal(await button.locator('img').count(), 0)
  }
  assert(await button.isEnabled())
  const name = (await button.innerText()).trim()
  await guild.getByRole('heading', { name, exact: true }).waitFor()
}
