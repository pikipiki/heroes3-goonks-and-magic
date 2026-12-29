import assert from 'node:assert/strict'

import type { PageLike } from './screen-identity-cases.types.mts'

async function assertClassicBattle(page: PageLike): Promise<void> {
  const { width, height } = page.viewportSize()
  const strategic = page.getByRole('region', { name: /strat[ée]gi/iu })
  if (width > height) assert.equal(await strategic.count(), 0)
  else await strategic.waitFor()
}

async function assertUpgradeOffer(page: PageLike): Promise<void> {
  await page
    .getByRole('button', { name: /Halberdier|Hallebardier/u })
    .first()
    .waitFor()
}

async function assertAvailableFamily(
  page: PageLike,
  french: boolean,
): Promise<void> {
  const purchase = page.getByRole('button', {
    name: french ? /^Recruter/u : /^Recruit/u,
  })
  await purchase.first().waitFor()
  assert(await purchase.first().isEnabled())
}

async function assertAdventureSpells(
  page: PageLike,
  french: boolean,
): Promise<void> {
  await page
    .getByRole('button', { name: french ? 'Lancer le sort' : 'Cast spell' })
    .waitFor()
}

async function assertVictory(page: PageLike, french: boolean): Promise<void> {
  await page
    .getByRole('heading', { name: french ? /Victoire/u : /Victory/u })
    .waitFor()
}

const identityAssertions: Map<
  string,
  (page: PageLike, french: boolean) => Promise<void>
> = new Map<string, (page: PageLike, french: boolean) => Promise<void>>([
  ['battle', assertClassicBattle],
  ['creature-upgrades', assertUpgradeOffer],
  ['hall', assertAvailableFamily],
  ['spellbook-adventure', assertAdventureSpells],
  ['battle-result', assertVictory],
])

export async function assertScreenIdentity(
  page: PageLike,
  screen: string,
  language: string,
): Promise<void> {
  await identityAssertions.get(screen)?.(page, language === 'fr')
}
