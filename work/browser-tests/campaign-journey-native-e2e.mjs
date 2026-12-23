import assert from 'node:assert/strict'
import { expect } from '../../tests/quality/node_modules/playwright/test.mjs'
import { countDistinctFrames, openNativeJourney } from './native-journey.mjs'

const browserName = process.env.TEST_BROWSER || 'chromium'
const campaign = 'Long Live the Queen'
const bonus = 'Start with 14 Pikemen'
const reinforcement = 14

const pikemen = ({ armies }) =>
  armies[0].slots
    .filter((slot) => slot?.key === 'core:pikeman')
    .reduce((total, { count }) => total + count, 0)

async function chooseCampaign({ page, engine }) {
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

async function readMessages({ page, engine }) {
  const read = []
  const next = ({ mode, turn, dialogPresentation }) =>
    (mode === 'map' && turn) ||
    (mode === 'dialog' &&
      dialogPresentation?.lines?.length > 0 &&
      !read.includes(dialogPresentation.lines[0]))
  let state = await engine.until(next, 'The adventure starts')
  while (state.mode === 'dialog') {
    const [line] = state.dialogPresentation.lines
    await page.getByText(line.slice(0, 40)).waitFor()
    await page.getByRole('button', { name: /Confirm$/ }).tap()
    read.push(line)
    state = await engine.until(next, 'The story goes on')
  }
  return { read, state }
}

const journey = await openNativeJourney({ browserName, language: 'en' })
try {
  const name = await chooseCampaign(journey)
  await startScenario(journey)
  await followIntroduction(journey)
  const { read, state } = await readMessages(journey)
  assert.equal(read.length, 4, 'Queen Catherine gives her whole briefing')
  assert.equal(state.day, 1)
  assert(pikemen(state) >= reinforcement, 'The chosen bonus joins the army')
  assert.deepEqual(journey.errors, [])
  console.log(
    `PASS campaign on ${browserName}: ${name}, introduction, ${read.length} messages, ${pikemen(state)} pikemen`,
  )
} catch (error) {
  await journey.page.screenshot({
    path: `${process.env.RUNNER_TEMP || '/tmp'}/campaign-journey-${browserName}.png`,
  })
  throw error
} finally {
  await journey.close()
}
