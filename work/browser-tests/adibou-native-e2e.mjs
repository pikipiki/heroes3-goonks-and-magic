import assert from 'node:assert/strict'
import filesystem from 'node:fs'
import path from 'node:path'
import { expect } from '../../tests/quality/node_modules/playwright/test.mjs'
import { adibouMap, adibouMapName } from './adibou-native-fixture.mjs'
import {
  chooseAction,
  countDistinctFrames,
  openNativeJourney,
  openTown,
  startScenario,
  tapBesideHero,
} from './native-journey.mjs'
import { stowWornArtifacts } from './native-hero-sheet.mjs'

const output = process.env.ADIBOU_OUTPUT || '/tmp/goonk-adibou-review'
const browserName =
  process.env.ADIBOU_BROWSER === 'webkit' ? 'webkit' : 'chromium'
const language = process.env.ADIBOU_LANGUAGE === 'fr' ? 'fr' : 'en'
const portrait = { width: 390, height: 844 }
const landscape = { width: 844, height: 390 }
const words = {
  en: {
    forms: ['Adibou', 'Royal Adibou'],
    towns: 'Towns',
    armies: 'Armies',
    armySheet: 'Organize armies',
    slot: (position, name) =>
      `Garrison, slot ${position} : ${name}, 2 creatures`,
    more: 'More',
    details: 'Details',
    close: 'Close',
    back: 'Back',
    animated: 'Animated',
    hall: 'Recruitment hall',
    formDescription: (name, rank) => `${name}, form ${rank}, unlocked`,
    selection: 'Selected creature recruitment',
    targets: 'Targets',
    attack: /^Attack · 1/,
  },
  fr: {
    forms: ['Adibou', 'Adibou royal'],
    towns: 'Villes',
    armies: 'Armées',
    armySheet: 'Organiser les armées',
    slot: (position, name) =>
      `Garnison, emplacement ${position} : ${name}, 2 créatures`,
    more: 'Plus',
    details: 'Fiche',
    close: 'Fermer',
    back: 'Retour',
    animated: 'Animation de',
    hall: 'Recrutement',
    formDescription: (name, rank) => `${name}, forme ${rank}, débloquée`,
    selection: 'Recrutement de la créature sélectionnée',
    targets: 'Cibles',
    attack: /^Attaquer · 1/,
  },
}[language]
const report = { captures: [], errors: [] }

async function capture({ page }, name) {
  const file = `after-${name}.png`
  await page.screenshot({ path: path.join(output, file) })
  report.captures.push(file)
}

async function inspectForm(journey, position) {
  const { page, engine } = journey
  const name = words.forms[position]
  await chooseAction(journey, words.armies)
  const armies = page.getByRole('dialog', { name: words.armySheet })
  await armies
    .getByRole('button', { name: words.slot(position + 1, name) })
    .tap()
  await armies.getByRole('button', { name: words.more, exact: true }).tap()
  await page.getByRole('menuitem', { name: words.details }).tap()
  const { creatureUnit } = await engine.untilMode('creature')
  assert.equal(creatureUnit.name, name)
  const preview = page.getByLabel(`${words.animated} ${name}`, { exact: true })
  for (const viewport of [portrait, landscape]) {
    await page.setViewportSize(viewport)
    await preview.waitFor()
    assert.equal(
      await page.getByRole('region', { name: words.selection }).count(),
      0,
      'A stationed creature offers no recruitment',
    )
    const frames = await countDistinctFrames(preview, 4)
    assert(frames >= 4, `${name} animates in ${viewport.width} px: ${frames}`)
    await capture(journey, `${position}-${viewport.width}`)
  }
  await page.setViewportSize(portrait)
  await page.getByRole('button', { name: words.close }).tap()
  await engine.untilMode('town')
  await armies.getByRole('button', { name: words.close }).tap()
  await armies.waitFor({ state: 'detached' })
}

async function selectHallForms(journey) {
  const { page, engine } = journey
  await chooseAction(journey, words.hall)
  const { fortFamilies } = await engine.until(
    (state) => state.mode === 'fort' && state.fortFamilies?.length === 8,
    'The hall lists its eight families',
  )
  const { variants } = fortFamilies[7]
  assert.deepEqual(
    variants.map((unit) => unit.name),
    words.forms,
  )
  const selection = page.getByRole('region', { name: words.selection })
  for (const [index, unit] of variants.entries()) {
    const form = page
      .getByRole('button', { name: unit.name })
      .filter({ has: page.getByText(unit.name, { exact: true }) })
    const description = words.formDescription(unit.name, ['I', 'II'][index])

    await expect(form).toHaveAttribute('aria-description', description)
    await form.tap()
    await engine.until(
      ({ fortSelectedId }) => fortSelectedId === unit.id,
      `The hall selects ${unit.name}`,
    )
    await selection
      .getByRole('heading', { name: unit.name, exact: true })
      .waitFor()
  }
  await capture(journey, 'hall')
  await page.getByRole('button', { name: words.close }).tap()
  await engine.untilMode('town')
}

const stackHealth = (unit) =>
  (unit.count - 1) * unit.maximumHealth + unit.currentHealth

async function strikeWithRoyalForm(journey) {
  const { page, engine } = journey
  const { battleUnits } = await engine.until(
    ({ mode, canAct, activeUnit }) =>
      mode === 'battle' && canAct && activeUnit?.key === 'goonk:adibouRoyal',
    'The royal form acts first',
  )
  const actor = battleUnits.find(({ key }) => key === 'goonk:adibouRoyal')
  const target = battleUnits.find((unit) => unit.enemy && unit.canMeleeAt)
  assert(target, 'The royal form reaches an enemy with a physical attack')
  assert.equal(actor.luck, 0)
  assert.equal(target.magicResistance, 0)
  const advantage = Math.min(60, Math.max(0, actor.attack - target.defense))
  const physicalCeiling = Math.ceil(
    actor.count * actor.damageMax * (1 + advantage * 0.05),
  )
  const damageSteps = [stackHealth(target)]
  const progress = { resolving: false }
  const unfollow = engine.onState((state) => {
    if (!state.canAct) progress.resolving = true
    const unit = state.battleUnits?.find(
      ({ stackId }) => stackId === target.stackId,
    )
    if (unit && stackHealth(unit) !== damageSteps.at(-1))
      damageSteps.push(stackHealth(unit))
  })
  await chooseAction(journey, words.targets)
  await page.getByRole('button', { name: words.attack }).tap()
  await engine.until(
    ({ canAct }) => damageSteps.length > 1 && progress.resolving && canAct,
    'The royal attack ends and a troop can act again',
  )
  unfollow()
  const damage = damageSteps[0] - damageSteps.at(-1)
  assert(
    damage > physicalCeiling,
    `The Royal Hoot adds magical damage: ${damage} over ${physicalCeiling}`,
  )
  report.royalAttack = { damageSteps, damage, physicalCeiling }
  await capture(journey, 'royal-hoot-battle')
}

async function returnToMap({ page, engine }) {
  await page.getByRole('button', { name: words.back, exact: true }).tap()
  await engine.untilMode('map')
}

async function playJourney(journey) {
  await startScenario(journey, adibouMapName)
  await stowWornArtifacts(journey, language)
  await openTown(journey, words.towns)
  for (const position of words.forms.keys())
    await inspectForm(journey, position)
  await selectHallForms(journey)
  await returnToMap(journey)
  if (process.env.ADIBOU_SKIP_BATTLE) return
  await tapBesideHero(journey, { right: 1, down: 0 })
  await strikeWithRoyalForm(journey)
}

filesystem.mkdirSync(output, { recursive: true })
const journey = await openNativeJourney({
  browserName,
  language,
  viewport: portrait,
  scenario: adibouMap,
})
try {
  await playJourney(journey)
  assert.deepEqual(journey.errors, [])
  console.log(`PASS both Adibou forms, hall and Royal Hoot (${browserName})`)
} catch (error) {
  report.failure = error.message
  report.state = journey.engine.current()
  report.lastActions = journey.engine.lastActions()
  await journey.page.screenshot({ path: path.join(output, 'failure.png') })
  throw error
} finally {
  report.errors = journey.errors
  filesystem.writeFileSync(
    path.join(output, 'after-report.json'),
    JSON.stringify(report, null, 2),
  )
  await journey.close()
}
