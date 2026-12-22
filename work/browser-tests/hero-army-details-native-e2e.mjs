import assert from 'node:assert/strict'
import { join } from 'node:path'
import {
  closePanel,
  openNativeJourney,
  startScenario,
} from './native-journey.mjs'
import {
  assertAnimatedTroop,
  openHeroSheet,
  openTroopDetails,
  selectHeroSection,
  troopSlot,
} from './native-hero-sheet.mjs'
import { showcaseNamed } from './native-showcase-fixture.mjs'

const browserName = process.env.BROWSER || 'chromium'
const language = process.env.UI_LANGUAGE === 'fr' ? 'fr' : 'en'
const portrait = { width: 390, height: 844 }
const landscape = { width: 844, height: 390 }
const captures = process.env.UI_CAPTURE_DIR || '/tmp'
const scenario = '000 - Hero army verification'

const heroArmy = ({ engine }) => {
  const { armies, heroWindow } = engine.current()
  return armies.find((army) => army.id === heroWindow.id).slots
}
const composition = (slots) =>
  slots.map((unit) => unit && { id: unit.id, count: unit.count })

async function inspectTroop(journey, slots, method) {
  const { page } = journey
  const troop = slots.find(Boolean)
  assert(troop, 'The hero leads a troop')
  const slot = troopSlot(journey, troop)
  const target =
    method === 'details'
      ? slot.getByText(troop.name, { exact: true })
      : slot.getByRole('img', { name: troop.name })
  if ((await slot.getAttribute('aria-pressed')) === 'true') await target.tap()
  for (const pressed of ['true', 'false', 'true']) {
    await target.tap()
    await page
      .getByRole('button', {
        name: `${troop.name} × ${troop.count}`,
        exact: true,
        pressed: pressed === 'true',
      })
      .waitFor()
  }
  const { previewUnits } = await openTroopDetails(journey, language, troop)
  assert(previewUnits.length, 'The engine prepares the troop preview')
  await assertAnimatedTroop(journey, language, troop)
  await page.screenshot({
    path: join(captures, `review-native-creature-${browserName}-${method}.png`),
  })
  await closePanel(journey, 'hero')
  await slot.waitFor()
  assert.deepEqual(composition(heroArmy(journey)), composition(slots))
}

const journey = await openNativeJourney({
  browserName,
  language,
  viewport: portrait,
  scenario: showcaseNamed(scenario),
})
try {
  await startScenario(journey, scenario)
  await openHeroSheet(journey, language)
  await selectHeroSection(journey, language, 'army')
  const slots = heroArmy(journey)
  await inspectTroop(journey, slots, 'details')
  await journey.page.setViewportSize(landscape)
  await inspectTroop(journey, slots, 'portrait')
  await closePanel(journey, 'map')
  assert.deepEqual(journey.errors, [])
  console.log(
    `PASS ${browserName} ${language} map, hero army, animated troop and return`,
  )
} catch (error) {
  await journey.page.screenshot({
    path: join(captures, `review-native-failure-${browserName}.png`),
  })
  throw error
} finally {
  await journey.close()
}
