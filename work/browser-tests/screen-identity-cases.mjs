import assert from 'node:assert/strict'

async function assertClassicBattle(page) {
  const { width, height } = page.viewportSize()
  const strategic = page.getByRole('region', { name: /strat[ée]gi/iu })
  if (width > height) assert.equal(await strategic.count(), 0)
  else await strategic.waitFor()
}

async function assertUpgradeOffer(page) {
  await page
    .getByRole('button', { name: /Halberdier|Hallebardier/u })
    .first()
    .waitFor()
}

async function assertAvailableFamily(page, french) {
  const purchase = page.getByRole('button', {
    name: french ? /^Recruter/u : /^Recruit/u,
  })
  await purchase.first().waitFor()
  assert(await purchase.first().isEnabled())
}

async function assertAdventureSpells(page, french) {
  await page
    .getByRole('button', { name: french ? 'Lancer le sort' : 'Cast spell' })
    .waitFor()
}

async function assertVictory(page, french) {
  await page
    .getByRole('heading', { name: french ? /Victoire/u : /Victory/u })
    .waitFor()
}

const identityAssertions = new Map([
  ['battle', assertClassicBattle],
  ['creature-upgrades', assertUpgradeOffer],
  ['hall', assertAvailableFamily],
  ['spellbook-adventure', assertAdventureSpells],
  ['battle-result', assertVictory],
])

export async function assertScreenIdentity(page, screen, language) {
  await identityAssertions.get(screen)?.(page, language === 'fr')
}
