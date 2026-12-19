import assert from 'node:assert/strict'
import { expectDialog, mapTile, waitForMap } from './wog-four-lots-turns.mjs'

export async function verifyMarket(page, command, language) {
  await command(page, 6)
  const goldBefore = await page.evaluate(() => goonkMobileState.resources[6])
  await mapTile(page, 10, 14, 1)
  await page.waitForFunction(() => goonkMobileState.hasPath)
  await command(page, 2)
  const notice = await expectDialog(
    page,
    language === 'fr'
      ? /compétence secondaire à oublier/
      : /secondary skill to forget/,
  )
  const remaining = () =>
    page.evaluate(() => goonkMobileState.heroes[0].movement)
  const beforePurchase = await remaining()
  await notice.locator('[data-dialog-choice="0"]').tap()
  await notice.locator('[data-dialog-confirm]').tap()
  await expectDialog(page, /2000|2[ , ]000/)
  await notice.locator('[data-dialog-confirm]').tap()
  await waitForMap(page)
  await page.waitForFunction(
    ({ gold, movement }) =>
      goonkMobileState.resources[6] === gold &&
      goonkMobileState.heroes[0].movement === movement,
    { gold: goldBefore - 2000, movement: beforePurchase - 500 },
  )
  assert.equal(
    await page.evaluate(() => goonkMobileState.resources[6]),
    goldBefore - 2000,
  )
  assert.equal(await remaining(), beforePurchase - 500)
  await command(page, 55)
  await page.waitForFunction(() => goonkMobileState.mode === 'hero')
  assert.equal(
    await page.evaluate(() =>
      goonkMobileState.heroWindow.skills.some((skill) => skill.espionage),
    ),
    false,
  )
}

export async function verifyTraining(page, command, language) {
  const wizardry = language === 'fr'
  const attribute = wizardry ? 2 : 0
  const scoreBefore = await page.evaluate(
    (index) => goonkMobileState.heroWindow.primarySkills[index],
    attribute,
  )
  await command(page, 63)
  await waitForMap(page)
  await command(page, 6)
  const goldBefore = await page.evaluate(() => goonkMobileState.resources[6])
  await mapTile(page, 15, 14, 1)
  await page.waitForFunction(() => goonkMobileState.hasPath)
  await command(page, 2)
  const notice = await expectDialog(
    page,
    wizardry ? /Choisissez un attribut/ : /Train in a battle discipline/,
  )
  await notice.locator('[data-dialog-choice="0"]').tap()
  await notice.locator('[data-dialog-confirm]').tap()
  const payment = await expectDialog(page, wizardry ? /Payer/ : /Purchase for/)
  const quote = await payment
    .getByText(wizardry ? /Payer/ : /Purchase for/)
    .first()
    .textContent()
  const amount = quote.match(/(?:Payer|Purchase for)\s+(\d[\d ,\u00a0\u202f]*)/)
  assert.ok(amount, quote)
  const expectedGold = goldBefore - Number(amount[1].replace(/\D/g, ''))
  await notice.locator('[data-dialog-confirm]').tap()
  await waitForMap(page)
  await page.waitForFunction(
    (gold) => goonkMobileState.resources[6] === gold,
    expectedGold,
  )
  assert.equal(
    await page.evaluate(() => goonkMobileState.resources[6]),
    expectedGold,
  )
  await command(page, 55)
  await page.waitForFunction(
    ({ index, score }) =>
      goonkMobileState.mode === 'hero' &&
      goonkMobileState.heroWindow.primarySkills[index] === score,
    { index: attribute, score: scoreBefore + 1 },
  )
  assert.equal(
    await page.evaluate(
      (index) => goonkMobileState.heroWindow.primarySkills[index],
      attribute,
    ),
    scoreBefore + 1,
  )
}
