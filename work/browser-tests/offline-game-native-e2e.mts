import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { expect } from '../../tests/quality/node_modules/playwright/test.mjs'
import { openLocalSite } from './local-site.mjs'
import { action, actionsOf } from './native-battle-steps.mjs'
import { followPublishedState } from './native-published-state.mjs'
import { openSavedProfile } from './saved-profile.mts'
import { silenceTestAudio } from './silent-audio.mjs'
import type { BrowserContext, Locator, Page } from 'playwright-core'
import type { PublishedStateObserver } from './native-published-state.mjs'
const origin = process.env.GOONK_TEST_ORIGIN || 'http://127.0.0.1:8777'
const longestInstall = 240_000
const journalLength = 20
const storageFailure = 'heroes-goonk.storage-failed'

const button = (page: Page, name: string): Locator =>
  page.getByRole('button', { name, exact: true })

const menu = (page: Page): Locator => button(page, 'New adventure')

async function savedOnDevice(context: BrowserContext): Promise<boolean> {
  const { origins } = await context.storageState()
  const saved = origins.flatMap(({ localStorage }) => localStorage)
  const refused = saved.find(({ name }) => name === storageFailure)

  return refused?.value !== 'true'
}

async function install(page: Page): Promise<void> {
  await menu(page).waitFor({ timeout: longestInstall })
  assert(
    await savedOnDevice(page.context()),
    `The browser keeps the game on the device\n${journal.join('\n')}`,
  )
  await expect(async () => {
    const response = await page.reload()
    await menu(page).waitFor()
    if (response === null) {
      throw new Error('Missing reload response')
    }

    assert(response.fromServiceWorker(), 'The device keeps its own copy')
  }).toPass({ timeout: longestInstall })
}

async function playWithoutNetwork(
  page: Page,
  engine: PublishedStateObserver,
): Promise<number> {
  await page.reload()
  await menu(page).tap()
  await engine.until(
    ({ mode, lobbyReady, selectedMap }) =>
      mode === 'lobby' && lobbyReady && Boolean(selectedMap),
    'The lobby opens without a network',
  )
  await button(page, 'Start adventure').tap()
  const { day } = await engine.until(
    ({ mode, turn }) => mode === 'map' && turn,
    'The adventure starts without a network',
  )
  await actionsOf(page).waitFor()
  if (day === undefined) {
    throw new Error('Missing day')
  }

  return day
}

const journal: Array<string> = []
const network = await openLocalSite({ origin })
const { context, close } = await openSavedProfile(chromium, {
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  bypassCSP: true,
})
try {
  const page = await context.newPage()
  page.setDefaultTimeout(120_000)
  const errors: Array<string> = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => journal.push(message.text()))
  page.on('requestfailed', (request) => journal.push(request.url()))
  await silenceTestAudio(page)
  const engine = await followPublishedState(page)
  await page.goto(`${network.origin}/game.html?mobile=1`)
  await install(page)

  network.cut()
  const day = await playWithoutNetwork(page, engine).catch(async (cause) => {
    const shown = await page.ariaSnapshot()
    const latest = journal.slice(-journalLength).join('\n')
    throw new Error(`${shown}\n${latest}`, { cause })
  })
  assert(network.refused() > 0, 'The game looked for the missing network')
  network.restore()
  await action(page, 'End turn').tap()
  await engine.until(
    (state) => state.mode === 'map' && state.turn && state.day === day + 1,
    'The same game goes on once the network is back',
  )
  assert.deepEqual(errors, [])
  console.log('PASS chromium real game launched and played without a network')
} finally {
  await close()
  network.close()
}
