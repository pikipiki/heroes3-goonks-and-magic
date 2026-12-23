import assert from 'node:assert/strict'
import { expect } from '../../tests/quality/node_modules/playwright/test.mjs'
import { PNG } from '../../tests/quality/node_modules/pngjs/lib/png.js'
import { creatureTownFixture } from './creature-town-fixture.mjs'
import {
  chooseAction,
  openNativeJourney,
  startScenario,
} from './native-journey.mjs'

const browserName = process.env.BROWSER || 'chromium'
const portrait = { width: 360, height: 659 }
const landscape = { width: 716, height: 279 }
const skills = ['ATT', 'DÉF', 'PUI', 'CON']
const paintedColours = 16
const iconShare = 0.44

async function openGuild(journey) {
  const { page, engine } = journey
  await startScenario(journey, '000 - Creature abilities')
  assert.equal(engine.current().towns.length, 10)
  await chooseAction(journey, 'Villes')
  await page.getByRole('button', { name: /\.castle$/ }).tap()
  await engine.untilMode('town')
  await chooseAction(journey, 'Recruter des héros')
  await engine.until(
    ({ dialogKind }) => dialogKind === 'tavern',
    'The engine opens the tavern',
  )
  await page.getByRole('button', { name: 'Guilde des voleurs' }).tap()
  const { thievesGuild } = await engine.until(
    ({ dialogKind }) => dialogKind === 'thieves-guild',
    'The engine opens the thieves guild',
  )
  return thievesGuild
}

function countColours(image, share = 1) {
  const { data, width, height } = PNG.sync.read(image)
  const colours = new Set()
  for (let row = 0; row < height; row += 1)
    for (let column = 0; column < width * share; column += 1)
      colours.add(data.readUInt32BE((row * width + column) * 4))
  return colours.size
}

async function verifyRankings({ page }, { rows, players }, viewport) {
  await page.getByRole('tab', { name: 'Tableau' }).tap()
  const table = page.getByRole('table', { name: 'Classements des royaumes' })
  const lines = table.getByRole('row')
  await expect(lines).toHaveCount(rows.length + 1)
  for (const [position, { ranks }] of rows.entries()) {
    const line = lines.nth(position + 1)
    if (viewport === landscape) await line.scrollIntoViewIfNeeded()
    await expect(line).toBeInViewport({ ratio: 0.99 })
    await expect(line.getByRole('cell')).toHaveText(
      players.map(({ color }) => String(ranks[color] ?? '?')),
    )
  }
}

async function verifyBestHero({ page }, { hero, primarySkills }) {
  await page.getByRole('tab', { name: 'Détails' }).tap()
  const details = page.getByRole('tabpanel', { name: 'Détails' })
  await expect(details.getByRole('definition')).toHaveText(
    primarySkills.map(String),
  )
  const portraitImage = details.getByRole('img', { name: hero })
  await expect(portraitImage).toBeInViewport({ ratio: 0.99 })
  await expect
    .poll(async () => countColours(await portraitImage.screenshot()))
    .toBeGreaterThan(paintedColours)
  for (const skill of skills) {
    const term = details.getByRole('term').filter({ hasText: skill })
    await expect(term).toBeInViewport({ ratio: 0.99 })
    await expect
      .poll(async () => countColours(await term.screenshot(), iconShare))
      .toBeGreaterThan(paintedColours)
  }
}

const journey = await openNativeJourney({
  browserName,
  language: 'fr',
  viewport: portrait,
  scenario: creatureTownFixture,
})
try {
  const guild = await openGuild(journey)
  assert.equal(guild.rows.length, 9, 'All nine original ranking categories')
  assert.equal(guild.primaryIcons.length, skills.length)
  const leader = guild.players.find(
    ({ primarySkills }) => primarySkills?.length === skills.length,
  )
  assert(leader, 'The best hero exposes the four original primary skills')
  assert(Number.isInteger(leader.heroPortrait), 'The best hero has a portrait')
  for (const viewport of [portrait, landscape]) {
    await journey.page.setViewportSize(viewport)
    await verifyRankings(journey, guild, viewport)
    await verifyBestHero(journey, leader)
    await journey.page.screenshot({
      path: `/tmp/guild-full-native-${browserName}-${viewport.width}.png`,
    })
  }
  assert.deepEqual(journey.errors, [])
  console.log(
    'PASS native French guild: original ranks, four hero skills, native portraits and icons, portrait without scrolling and landscape',
  )
} finally {
  await journey.close()
}
