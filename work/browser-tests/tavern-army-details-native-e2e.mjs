import assert from 'node:assert/strict'
import { creatureTownFixture } from './creature-town-fixture.mjs'
import {
  chooseAction,
  closePanel,
  openNativeJourney,
  startScenario,
} from './native-journey.mjs'
import {
  openTroopDetails,
  selectHeroSection,
  troopSlot,
} from './native-hero-sheet.mjs'

const browserName =
  process.env.TEST_BROWSER === 'webkit' ? 'webkit' : 'chromium'
const language = process.env.UI_LANGUAGE === 'en' ? 'en' : 'fr'
const portrait = { width: 430, height: 873 }
const landscape = { width: 716, height: 335 }
const words = {
  en: {
    towns: 'Towns',
    tavern: 'Recruit heroes',
    equipment: (name) => `Equipment of ${name}`,
    split: 'Split',
    army: 'Army',
    upgrade: /^Upgrade to/,
  },
  fr: {
    towns: 'Villes',
    tavern: 'Recruter des héros',
    equipment: (name) => `Équipement de ${name}`,
    split: 'Scinder',
    army: 'Armée',
    upgrade: /^Améliorer en/,
  },
}[language]

const composition = ({ slots }) =>
  slots.map((unit) => unit && [unit.id, unit.count])

async function openTavern(journey) {
  const { page, engine } = journey
  await startScenario(journey, '000 - Creature abilities')
  await chooseAction(journey, words.towns)
  await page.getByRole('button', { name: /\.castle$/ }).tap()
  await engine.untilMode('town')
  await chooseAction(journey, words.tavern)
  return engine.until(
    ({ dialogKind, tavernHeroes }) =>
      dialogKind === 'tavern' && Object.keys(tavernHeroes ?? {}).length === 2,
    'The engine opens the tavern',
  )
}

async function inspectTroop(journey, unit, method) {
  const { page, engine } = journey
  const slot = troopSlot(journey, unit)
  if (method === 'button') {
    await slot.getByText(unit.name, { exact: true }).tap()
    assert(await page.getByRole('checkbox', { name: words.split }).isDisabled())
    await openTroopDetails(journey, language, unit)
  } else {
    await slot.getByRole('img', { name: unit.name }).tap()
    await engine.until(
      ({ mode, creatureUnit }) =>
        mode === 'creature' && creatureUnit?.id === unit.id,
      `The portrait opens ${unit.name}`,
    )
  }
  assert.equal(engine.current().creatureUnit.count, unit.count)
  await page
    .getByRole('heading', { name: `${unit.name} × ${unit.count}`, exact: true })
    .waitFor()
  assert.equal(
    await page.getByRole('button', { name: words.upgrade }).count(),
    0,
    'A candidate troop offers no upgrade',
  )
  await closePanel(journey, 'hero')
  await page.getByRole('region', { name: words.army, exact: true }).waitFor()
}

async function demonstrateCandidate(journey, { name }) {
  const { page, engine } = journey
  await page.setViewportSize(portrait)
  await page
    .getByRole('button', { name: words.equipment(name), exact: true })
    .tap()
  await engine.until(
    ({ mode, heroWindow }) => mode === 'hero' && heroWindow?.owned === false,
    `The engine shows the candidate ${name}`,
  )
  await selectHeroSection(journey, language, 'army')
  const [army] = engine.current().armies
  const unit = army.slots.find(Boolean)
  assert(unit, `${name} leads a troop`)
  for (const [viewport, method] of [
    [portrait, 'button'],
    [landscape, 'art'],
  ]) {
    await page.setViewportSize(viewport)
    await inspectTroop(journey, unit, method)
    assert.deepEqual(composition(engine.current().armies[0]), composition(army))
  }
  await closePanel(journey, 'dialog')
  await engine.until(
    ({ dialogKind }) => dialogKind === 'tavern',
    'The tavern returns',
  )
  console.log(
    'PASS candidate army details through action and portrait',
    browserName,
    language,
    name,
    unit.name,
  )
}

const tavernState = ({ resources, tavernHeroes }) => ({
  resources,
  tavernHeroes,
})

const journey = await openNativeJourney({
  browserName,
  language,
  viewport: portrait,
  scenario: creatureTownFixture,
})
try {
  const original = tavernState(await openTavern(journey))
  for (const candidate of Object.values(original.tavernHeroes))
    await demonstrateCandidate(journey, candidate)
  assert.deepEqual(tavernState(journey.engine.current()), original)
  assert.deepEqual(journey.errors, [])
} finally {
  await journey.close()
}
