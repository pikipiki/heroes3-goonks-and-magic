import assert from 'node:assert/strict'
import { expect } from '../../tests/quality/node_modules/playwright/test.mjs'
import { openSpellbook } from './native-hero-sheet.mjs'
import { countDistinctFrames, openNativeJourney } from './native-journey.mjs'

const browserName = process.env.TEST_BROWSER || 'chromium'
const storyCampaign = 'Long Live the Queen'
const bonus = 'Start with 14 Pikemen'
const reinforcement = 14
const scriptedCampaign = 'The Samaritan'
const chosenName = 'Aria'
const chosenSpell = 'Slow'

const pikemen = ({ armies }) =>
  armies[0].slots
    .filter((slot) => slot?.key === 'core:pikeman')
    .reduce((total, { count }) => total + count, 0)

async function chooseCampaign({ page, engine }, campaign) {
  await page.getByRole('button', { name: 'Campaign mode' }).tap()
  await page.getByRole('button', { name: campaign, exact: true }).tap()
  const { campaignScenario } = await engine.untilMode('campaign-scenario')
  await page.getByRole('heading', { name: campaign }).waitFor()
  await page
    .getByRole('heading', { name: campaignScenario.scenarioName })
    .waitFor()
  return campaignScenario.scenarioName
}

async function startScenario({ page, engine }) {
  const start = page.getByRole('button', { name: 'Start scenario' })
  await expect(start).toBeDisabled()
  await page.getByRole('button', { name: bonus }).tap()
  await expect(page.getByRole('button', { name: bonus })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await start.tap()
  await engine.untilMode('campaign-intro')
}

async function followIntroduction({ page }) {
  const film = page.getByLabel('Campaign introduction', { exact: true })
  const frames = await countDistinctFrames(film, 3)
  assert(frames > 2, 'The introduction plays')
  await page.getByRole('button', { name: /^Continue/ }).tap()
  await film.waitFor({ state: 'detached' })
}

const opening = (line) => line.replace(/[{}]/g, '').split('\n')[0].slice(0, 40)

async function readMessages({ page, engine }, read = []) {
  const next = ({ mode, turn, dialogPresentation }) =>
    (mode === 'map' && turn) ||
    (mode === 'dialog' &&
      dialogPresentation?.lines?.length > 0 &&
      !read.includes(dialogPresentation.lines[0]))
  let state = await engine.until(next, 'The adventure starts')
  while (state.mode === 'dialog') {
    const [line] = state.dialogPresentation.lines
    await page.getByText(opening(line)).first().waitFor()
    await page.getByRole('button', { name: /Confirm$/ }).tap()
    read.push(line)
    state = await engine.until(next, 'The story goes on')
  }
  return { read, state }
}

async function returnHome({ page, engine }) {
  await page.getByRole('button', { name: 'Game menu' }).tap()
  await page.getByRole('button', { name: 'New game' }).tap()
  await page.getByRole('button', { name: 'Return to main menu' }).tap()
  await engine.untilMode('menu')
}

async function answerScript(journey) {
  const { page, engine } = journey
  await chooseCampaign(journey, scriptedCampaign)
  const start = page.getByRole('button', { name: 'Start scenario' })
  const { campaignScenario } = engine.current()
  if (!campaignScenario.canStart)
    await page
      .getByRole('button', { name: campaignScenario.bonuses[0].description })
      .tap()
  await start.tap()
  await engine.untilMode('campaign-intro')
  await page.getByRole('button', { name: /^Continue/ }).tap()
  const { dialogPresentation } = await engine.until(
    ({ dialogKind }) => dialogKind === 'source-campaign',
    'The campaign asks its question',
  )
  const { choices, selection } = dialogPresentation.scriptDialog
  const wanted = choices.find(({ label }) => label === chosenSpell)
  assert.notEqual(selection, wanted.value, 'The answer is not the default one')
  await page.getByRole('textbox', { name: 'Name yourself' }).fill(chosenName)
  await page.getByRole('radio', { name: new RegExp(`^${chosenSpell}`) }).check()
  await page.getByRole('button', { name: /Confirm$/ }).tap()
  await readMessages(journey, dialogPresentation.lines)
  const refused = choices.filter(({ label }) => label !== chosenSpell)
  await openSpellbook(journey, 'en')
  await page.getByRole('tab', { name: 'Combat spells' }).tap()
  const { spellbook } = await engine.until(
    (state) => state.spellbook?.combatSpells && state.spellbook.spells,
    'The combat spells are listed',
  )
  const known = spellbook.spells.map(({ name }) => name)
  assert(known.includes(chosenSpell), `${chosenSpell} is learnt: ${known}`)
  assert(refused.every(({ label }) => !known.includes(label)))
  await page.getByText(chosenSpell, { exact: true }).first().waitFor()
  return engine.current().heroName
}

const journey = await openNativeJourney({ browserName, language: 'en' })
try {
  const name = await chooseCampaign(journey, storyCampaign)
  await startScenario(journey)
  await followIntroduction(journey)
  const { read, state } = await readMessages(journey)
  assert.equal(read.length, 4, 'Queen Catherine gives her whole briefing')
  assert.equal(state.day, 1)
  assert(pikemen(state) >= reinforcement, 'The chosen bonus joins the army')
  await returnHome(journey)
  const heroName = await answerScript(journey)
  assert.equal(heroName, chosenName)
  assert.deepEqual(journey.errors, [])
  console.log(
    `PASS campaign on ${browserName}: ${name}, introduction, ${read.length} messages, ${pikemen(state)} pikemen, then ${heroName} learns ${chosenSpell}`,
  )
} catch (error) {
  await journey.page.screenshot({
    path: `${process.env.RUNNER_TEMP || '/tmp'}/campaign-journey-${browserName}.png`,
  })
  throw error
} finally {
  await journey.close()
}
