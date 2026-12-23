import assert from 'node:assert/strict'
import { expect } from '../../tests/quality/node_modules/playwright/test.mjs'
import {
  beginAdventure,
  openLobby,
  openNativeJourney,
  selectScenario,
} from './native-journey.mjs'
import { showcaseNamed } from './native-showcase-fixture.mjs'

const browserName = process.env.BROWSER || 'chromium'
const portrait = { width: 390, height: 844 }
const landscape = { width: 844, height: 390 }
const scenario = '000 - Lobby verification'
const hard = 2

async function chooseTower({ page, engine }) {
  const { factions } = engine.current()
  const { id: tower, name } = factions.find(({ key }) => key === 'core:tower')
  const card = page.getByRole('button', { name: /^Faction de départ/ }).first()
  await card.tap()
  await page
    .getByRole('dialog', { name: 'Ton château' })
    .getByRole('button', { name, exact: true })
    .tap()
  await engine.until(
    ({ selectedFaction }) => selectedFaction === tower,
    'The engine selects the tower',
  )
  await expect(card).toHaveAccessibleName(new RegExp(` ${name} `))
}

async function chooseDifficulty({ page, engine }) {
  const level = page
    .getByRole('radiogroup', { name: 'Difficulté' })
    .getByRole('radio', { name: 'Difficile' })
  await level.tap()
  await engine.until(
    ({ difficulty }) => difficulty === hard,
    'The engine acknowledges the difficulty',
  )
  await expect(level).toBeChecked()
}

async function verifyStartAction({ page }, viewport) {
  await page.setViewportSize(viewport)
  const start = page.getByRole('button', { name: 'Commencer l’aventure' })
  await expect(start).toBeEnabled()
  await expect(start).toBeInViewport({ ratio: 0.99 })
  await page.screenshot({
    path: `/tmp/goonk-lobby-native-${browserName}-${viewport.width}.png`,
  })
}

async function leaveLobby({ page }) {
  await expect(page.getByRole('heading', { name: 'Ton aventure' })).toHaveCount(
    0,
  )
}

const journey = await openNativeJourney({
  browserName,
  language: 'fr',
  viewport: portrait,
  scenario: showcaseNamed(scenario),
})
try {
  await openLobby(journey)
  await chooseTower(journey)
  await chooseDifficulty(journey)
  await verifyStartAction(journey, portrait)
  await verifyStartAction(journey, landscape)
  await journey.page.setViewportSize(portrait)
  await selectScenario(journey, scenario)
  await beginAdventure(journey)
  await leaveLobby(journey)
  assert.deepEqual(journey.errors, [])
  console.log(
    'PASS native new-game setup, difficulty acknowledgement, both orientations and actual adventure launch',
  )
} finally {
  await journey.close()
}
