import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { selectHeroTab } from './native-ui-actions.mjs'

const statNames = [
  'attack',
  'defense',
  'damageMin',
  'damageMax',
  'health',
  'speed',
]

function assertRankStats(ranks) {
  for (const entry of ranks) {
    for (const name of statNames) assert(Number.isFinite(entry.stats?.[name]))
  }
  const first = ranks[0].stats
  const last = ranks.at(-1).stats
  const summary = JSON.stringify(ranks.map((entry) => entry.stats))
  for (const name of statNames) assert(last[name] >= first[name], summary)
  assert(
    statNames.some((name) => last[name] > first[name]),
    summary,
  )
}

async function openRankPreview(page, troop) {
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
  assertRankStats(unit.experienceRanks)
  await verifyStablePreview(page)
  return unit
}

async function verifyStablePreview(page) {
  const tabs = page.locator('.creature-inspection__tabs')
  await tabs.waitFor()
  const canvas = page.locator('.creature-stage canvas')
  const geometry = () => Promise.all([tabs.boundingBox(), canvas.boundingBox()])
  const originalGeometry = await geometry()
  await page.locator('[data-creature-tab="statistics"]').tap()
  assert.deepEqual(await geometry(), originalGeometry)
  await page.locator('[data-creature-tab="description"]').tap()
  assert.deepEqual(await geometry(), originalGeometry)
  await page.locator('[data-creature-tab="statistics"]').tap()
}

async function captureRankViews(page, prefix, output) {
  const preview = page.locator('[data-creature-experience] .creature-rank')
  await preview.scrollIntoViewIfNeeded()
  await page.screenshot({ path: join(output, `${prefix}-detail.png`) })
  const radar = page.locator('#creature-tab-panel .creature-rank__radar')
  await radar.locator('svg').first().waitFor()
  await radar.scrollIntoViewIfNeeded()
  await page.screenshot({ path: join(output, `${prefix}-radar.png`) })
}

export async function verifyRankProgression({ page, troop, output, viewport }) {
  const unit = await openRankPreview(page, troop)
  const name = `rank-${troop.key.replace(/\W+/g, '-')}`
  await captureRankViews(page, `${name}-landscape`, output)
  await page.setViewportSize({ width: 820, height: 1180 })
  await page.waitForFunction(() => {
    const viewport = document.querySelector('#mobile-viewport')
    return viewport && viewport.clientHeight > viewport.clientWidth
  })
  await verifyStablePreview(page)
  const portrait = await page.locator('.creature-stage canvas').boundingBox()
  const chart = await page.locator('.creature-inspection__chart').boundingBox()
  assert(portrait && chart && chart.x === portrait.x)
  assert(chart.y >= portrait.y + portrait.height)
  await captureRankViews(page, `${name}-ipad-portrait`, output)
  await page.locator('[data-presentation-close]:visible').tap()
  await page.waitForFunction(() => goonkMobileState.mode === 'hero')
  await page.setViewportSize(viewport)
  return unit.experienceRanks
}

const levelSixGains = [
  { rank: 5, attack: 4, defense: 4, damageMin: 4, damageMax: 5 },
  { rank: 6, attack: 5, defense: 5, damageMin: 5, damageMax: 6 },
]

function assertLevelSixGains(ranks) {
  const base = ranks[0].stats
  for (const { rank, ...gains } of levelSixGains) {
    for (const [name, gain] of Object.entries(gains)) {
      assert.equal(ranks[rank].stats[name] - base[name], gain, name)
    }
    assert(ranks[rank].stats.health > base.health)
  }
}

export async function verifyFixtureRanks({ page, troops, output, viewport }) {
  const archer = troops.find((unit) => unit.key === 'core:archer')
  assert(archer, 'The fixture starts with an Archer that has rank abilities')
  const archerRanks = await verifyRankProgression({
    page,
    troop: archer,
    output,
    viewport,
  })
  assert(archerRanks.some((rank) => rank.bonuses.length > 0))
  await selectHeroTab(page, 'worn')
  await selectHeroTab(page, 'army')
  const exalted = troops.find((unit) => unit.key === 'goonk:bobopeExalted')
  assert(exalted, 'The fixture starts with a level 6 Goonk troop')
  const exaltedRanks = await verifyRankProgression({
    page,
    troop: exalted,
    output,
    viewport,
  })
  assertLevelSixGains(exaltedRanks)
  await writeFile(
    join(output, 'rank-stats.json'),
    JSON.stringify({ archer: archerRanks, exalted: exaltedRanks }, null, 2),
  )
  return archerRanks
}
