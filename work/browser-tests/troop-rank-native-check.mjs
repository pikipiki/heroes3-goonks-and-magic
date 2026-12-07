import assert from 'node:assert/strict'
import { join } from 'node:path'

export async function verifyRankProgression({ page, troop, output, viewport }) {
  await page
    .locator(`[data-army-slot="${troop.slot}"] .hero-army-slot-name`)
    .tap()
  const details = page.locator('[data-hero-army-details]')
  if (!(await details.isVisible())) {
    await page.locator('.hero-army-dock-tools .ui-overflow-trigger').tap()
  }
  await details.tap()
  await page.waitForFunction(() => goonkMobileState.mode === 'creature')
  const unit = await page.evaluate(() => goonkMobileState.creatureUnit)
  assert.equal(unit.id, troop.id)
  assert.equal(unit.experienceEnabled, true)
  assert.deepEqual(
    unit.experienceRanks.map((entry) => entry.rank),
    Array.from({ length: 11 }, (_unused, rank) => rank),
  )
  for (const [index, entry] of unit.experienceRanks.entries()) {
    assert(entry.threshold >= (unit.experienceRanks[index - 1]?.threshold ?? 0))
    assert(Array.isArray(entry.bonuses))
  }
  const experience = page.locator('[data-creature-experience]')
  await page.screenshot({ path: join(output, 'rank-landscape.png') })
  await page.setViewportSize({ width: 390, height: 844 })
  await page.waitForFunction(() => {
    const [first, second] = document.querySelectorAll(
      '[data-creature-experience] .MuiRating-icon',
    )
    return (
      first &&
      second &&
      first.getBoundingClientRect().x < second.getBoundingClientRect().x
    )
  })
  await page.screenshot({ path: join(output, 'rank-portrait.png') })
  const disclosure = experience.locator('[data-ui-accordion-summary]')
  await disclosure.tap()
  await experience
    .locator('[data-ui-accordion-summary][aria-expanded=true]')
    .waitFor()
  assert.equal(await experience.locator('[aria-current="step"]').count(), 1)
  await experience.locator('[aria-current="step"]').scrollIntoViewIfNeeded()
  await page.screenshot({ path: join(output, 'rank-progression.png') })
  await disclosure.tap()
  await page.locator('[data-presentation-close]:visible').tap()
  await page.waitForFunction(() => goonkMobileState.mode === 'hero')
  await page.setViewportSize(viewport)
  return unit.experienceRanks
}
