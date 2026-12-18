import assert from 'node:assert/strict'
import { join } from 'node:path'

export const detailLanguage = process.env.WOG_DETAIL_LANGUAGE || 'en'
export const detailBaseline = process.env.WOG_DETAIL_BASELINE === '1'
const detailViewports = [
  { width: 390, height: 844 },
  { width: 932, height: 430 },
]

async function openArtifactSets(page) {
  const field = page.locator('.ui-hero-section-field [role=combobox]')
  await field.tap()
  await page
    .getByRole('option', {
      name: detailLanguage === 'fr' ? 'Ensembles d’artefacts' : 'Artifact sets',
      exact: true,
    })
    .tap()
}

export async function captureDetails(page, output, screen) {
  if (!output) return
  for (const viewport of detailViewports) {
    await page.setViewportSize(viewport)
    await page.waitForFunction(
      ({ width, height }) => {
        const bounds = document
          .querySelector('#mobile-viewport')
          .getBoundingClientRect()
        return (
          Math.abs(bounds.width - width) <= 2 &&
          Math.abs(bounds.height - height) <= 2
        )
      },
      viewport,
      { timeout: 5000 },
    )
    if (screen === 'artifact-sets' && !detailBaseline)
      await page
        .locator('.artifact-set-card')
        .first()
        .waitFor({ state: 'visible' })
    await page.screenshot({
      path: join(output, `${screen}-${detailLanguage}-${viewport.width}.png`),
      animations: 'disabled',
    })
  }
}

async function verifyLanguageSwitch(page, labels) {
  const setLocale = (locale) =>
    page.evaluate(async (language) => {
      const { setLanguage } = await import(
        new URL('./web/i18n.mjs', location.href)
      )
      setLanguage(language)
    }, locale)

  const alternate = detailLanguage === 'fr' ? 'en' : 'fr'
  await setLocale(alternate)
  for (const [selector, english, french] of labels) {
    const text = alternate === 'fr' ? french : english
    await page.locator(selector).filter({ hasText: text }).first().waitFor()
  }
  await setLocale(detailLanguage)
}

export async function reviewCommanderChoice(page, output) {
  if (!detailBaseline && output) {
    assert.match(
      await page.locator('#progression-title').innerText(),
      /Commander career|Carrière du commandant/i,
    )
    const fighter = page.locator(
      '[data-progression-choice="0"] .career-effects',
    )
    await fighter.waitFor({ state: 'visible' })
    assert.match(await fighter.innerText(), /-30/)
    assert.match(await fighter.innerText(), /1 in 3|1 chance sur 3/)
  }
  await captureDetails(page, output, 'commander-career')
  if (!detailBaseline && output)
    await verifyLanguageSwitch(page, [
      ['#progression-title', 'Commander career', 'Carrière du commandant'],
      ['[data-progression-choice="0"]', 'Fighter', 'Combattant'],
      ['.career-effects', 'Starting profile', 'Profil de départ'],
    ])
  await page.setViewportSize({ width: 932, height: 430 })
  await page.locator('[data-progression-choice="8"]').tap()
  await page.setViewportSize({ width: 390, height: 844 })
  await page.locator('[data-progression-choice="0"]').tap()
  await page.locator('[data-progression-confirm]').tap()
}

export async function reviewArtifactSets(page, output) {
  await openArtifactSets(page)
  const dragon = page.locator('.artifact-set-card').first()
  await dragon.waitFor({ state: 'visible' })
  assert.match(await dragon.innerText(), /5\/6/)
  assert.match(
    await dragon.innerText(),
    /Changed totals at 6 pieces|Nouveaux totaux à 6 pièces/,
  )
  const upcoming = dragon.locator('.artifact-set-card__tiers section').last()
  assert.match(await upcoming.innerText(), /(?:Attack|Attaque) \+7/)
  assert.doesNotMatch(
    await upcoming.innerText(),
    /critical|critique|crit chance/i,
  )
  const disclosure = dragon.locator('.MuiAccordionSummary-root')
  await disclosure.tap()
  await dragon.getByText(/^(In backpack|Dans le sac)$/).waitFor()
  await disclosure.tap()
  await captureDetails(page, output, 'artifact-sets')
  await verifyLanguageSwitch(page, [
    ['.artifact-set-card h3', "Dragon's Fire", 'Feu du dragon'],
    ['.artifact-set-card__tiers h4', 'Current bonuses', 'Bonus actuels'],
  ])
  await page.locator('.ui-hero-section-field [role=combobox]').tap()
  await page
    .getByRole('option', {
      name: detailLanguage === 'fr' ? 'Équipement' : 'Equipment',
      exact: true,
    })
    .tap()
}
