import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { expect } from '../../tests/quality/node_modules/playwright/test.mjs'
import { closePanel } from './native-journey.mjs'
import {
  openTroopDetails,
  releaseTroop,
  selectTroop,
} from './native-hero-sheet.mjs'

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

const phrases = {
  en: {
    description: 'Description',
    experience: 'Troop experience',
    detail: 'Troop experience',
    animated: 'Animated',
    attack: 'ATK',
  },
  fr: {
    description: 'Description',
    experience: 'Expérience des troupes',
    detail: 'Expérience de la troupe',
    animated: 'Animation de',
    attack: 'ATQ',
  },
}

const rankSheet = ({ page }, language, { name }) => {
  const words = phrases[language]
  const tab = (label) => page.getByRole('tab', { name: label, exact: true })
  return {
    tabs: page.getByRole('tablist'),
    portrait: page.getByLabel(`${words.animated} ${name}`, { exact: true }),
    description: tab(words.description),
    experience: tab(words.experience),
    preview: page.getByRole('region', { name: words.detail }),
    chart: page
      .getByRole('img', { includeHidden: true })
      .filter({ hasText: words.attack }),
  }
}

async function openRankPreview(journey, language, troop) {
  await selectTroop(journey, troop)
  const { creatureUnit: unit } = await openTroopDetails(
    journey,
    language,
    troop,
  )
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
  return unit
}

async function verifyStablePreview({
  tabs,
  portrait,
  description,
  experience,
}) {
  await tabs.waitFor()
  const geometry = () =>
    Promise.all([tabs.boundingBox(), portrait.boundingBox()])
  const originalGeometry = await geometry()
  await experience.tap()
  assert.deepEqual(await geometry(), originalGeometry)
  await description.tap()
  assert.deepEqual(await geometry(), originalGeometry)
  await experience.tap()
}

async function captureRankViews({ page }, { preview, chart }, prefix, output) {
  await preview.scrollIntoViewIfNeeded()
  await page.screenshot({ path: join(output, `${prefix}-detail.png`) })
  await chart.waitFor()
  await chart.scrollIntoViewIfNeeded()
  await page.screenshot({ path: join(output, `${prefix}-radar.png`) })
}

async function assertChartBelowPortrait({ portrait, chart }) {
  await expect
    .poll(async () => {
      const picture = await portrait.boundingBox()
      const radar = await chart.boundingBox()
      const centre = ({ x: left, width }) => left + width / 2
      return (
        radar.y >= picture.y + picture.height &&
        Math.abs(centre(radar) - centre(picture)) <= 1
      )
    })
    .toBe(true)
}

export async function verifyRankProgression({
  journey,
  language,
  troop,
  output,
  viewport,
}) {
  const { page } = journey
  const unit = await openRankPreview(journey, language, troop)
  const sheet = rankSheet(journey, language, troop)
  const name = `rank-${troop.key.replace(/\W+/g, '-')}`
  await verifyStablePreview(sheet)
  await captureRankViews(journey, sheet, `${name}-landscape`, output)
  await page.setViewportSize({ width: 820, height: 1180 })
  await assertChartBelowPortrait(sheet)
  await verifyStablePreview(sheet)
  await assertChartBelowPortrait(sheet)
  await captureRankViews(journey, sheet, `${name}-ipad-portrait`, output)
  await closePanel(journey, 'hero')
  await page.setViewportSize(viewport)
  await releaseTroop(journey, troop)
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

export async function verifyFixtureRanks({ troops, ...context }) {
  const archer = troops.find((unit) => unit.key === 'core:archer')
  assert(archer, 'The fixture starts with an Archer that has rank abilities')
  const archerRanks = await verifyRankProgression({ ...context, troop: archer })
  assert(archerRanks.some((rank) => rank.bonuses.length > 0))
  const exalted = troops.find((unit) => unit.key === 'goonk:bobopeExalted')
  assert(exalted, 'The fixture starts with a level 6 Goonk troop')
  const exaltedRanks = await verifyRankProgression({
    ...context,
    troop: exalted,
  })
  assertLevelSixGains(exaltedRanks)
  await writeFile(
    join(context.output, 'rank-stats.json'),
    JSON.stringify({ archer: archerRanks, exalted: exaltedRanks }, null, 2),
  )
  return archerRanks
}
