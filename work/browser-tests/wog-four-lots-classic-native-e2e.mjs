import assert from 'node:assert/strict'
import { chromium, webkit } from 'playwright-core'
import { silenceTestAudio } from './silent-audio.mjs'
import { selectHeroTab } from './native-ui-actions.mjs'
import {
  installBountySeed,
  verifyBounty,
  verifyBountyReward,
} from './wog-four-lots-bounty.mjs'
import { adventureFixture } from './wog-four-lots-adventure-fixture.mjs'
import { verifyLimitedMine } from './wog-four-lots-mines.mjs'
import { verifyFleeLoot } from './wog-four-lots-loot.mjs'
import { verifyArtifactLoot } from './wog-four-lots-artifact-loot.mjs'
import { verifyKarmicBattle } from './wog-four-lots-karmic.mjs'
import { verifyMachineCapture } from './wog-four-lots-machines.mjs'
import { verifyTeamAi } from './wog-four-lots-ai.mjs'
import { verifyEspionage } from './wog-four-lots-espionage.mjs'
import { verifyMarket, verifyTraining } from './wog-four-lots-training.mjs'
import { verifyWizardryScroll } from './wog-four-lots-wizardry.mjs'
import { expectDialog, mapTile, waitForMap } from './wog-four-lots-turns.mjs'
import {
  verifyRemoteVisit,
  verifyWarehouseImport,
} from './wog-four-lots-remote.mjs'
import {
  warehouseH3mFile,
  warehouseH3mFixture,
  warehouseH3mTitle,
} from './wog-four-lots-warehouse-h3m.mjs'

const origin = process.env.GOONK_TEST_ORIGIN ?? 'http://127.0.0.1:8777'
const startupTimeout = Number(process.env.GOONK_STARTUP_TIMEOUT ?? 240_000)
const specialScenarios = {
  warehouses: { options: [87], verify: verifyWarehouseImport },
  'team-ai': { options: [59, 78, 79], verify: verifyTeamAi },
  espionage: { options: [90], verify: verifyEspionage },
  'loot-artifacts': { options: [82], verify: verifyArtifactLoot },
  'wizardry-scroll': { options: [86], verify: verifyWizardryScroll },
  'bounty-combat': { options: [91], verify: verifyBountyReward },
}
const suites = [
  { browser: chromium, language: 'en', viewport: { width: 932, height: 430 } },
  { browser: webkit, language: 'fr', viewport: { width: 430, height: 932 } },
  ...Object.keys(specialScenarios).map((variant) => ({
    browser: chromium,
    language: 'en',
    viewport: { width: 932, height: 430 },
    variant,
  })),
]

function command(page, ...payload) {
  const size = 6 - payload.length
  return page.evaluate(
    (args) => Module._vcmiMobileCommand(...args),
    [...payload, ...Array(size).fill(0)],
  )
}

async function start(page, language, variant) {
  const warehouseImport = variant === 'warehouses'
  await silenceTestAudio(page)
  if (language === 'en') await installBountySeed(page, variant ? 725 : 726)
  await page.addInitScript((locale) => {
    localStorage.setItem('heroes-goonk.language', locale)
    sessionStorage.setItem('heroes-goonk.storage-failed', 'true')
  }, language)
  await page.goto(origin + '/?mobile=1&skip-autoresume=1')
  await page.waitForURL(/\/game\.html\?/, { timeout: startupTimeout })
  await page.waitForFunction(
    () =>
      window.goonkEngineStartupError ||
      (window.goonkMobileState?.mode === 'menu' &&
        window.goonkSessionRecovery?.phase === 'done'),
    null,
    { timeout: startupTimeout },
  )
  const startupError = await page.evaluate(() => window.goonkEngineStartupError)
  assert.ok(!startupError, String(startupError))
  await page.evaluate(
    ({ filename, bytes }) =>
      Module.FS.writeFile(
        `/home/web_user/.local/share/vcmi/Maps/${filename}`,
        new Uint8Array(bytes),
      ),
    {
      filename: warehouseImport
        ? warehouseH3mFile
        : 'WoG-Classic-Validation.vmap',
      bytes: [
        ...(warehouseImport
          ? warehouseH3mFixture()
          : adventureFixture(language, variant)),
      ],
    },
  )
  await command(page, 20, 1)
  await page.waitForFunction(
    () => goonkMobileState.mode === 'lobby' && goonkMobileState.lobbyReady,
  )
  const map = await page.waitForFunction(
    (title) =>
      goonkMobileState.maps?.find(({ name }) =>
        title ? name === title : name.startsWith('000 - WoG '),
      ),
    warehouseImport ? warehouseH3mTitle : null,
  )
  const { index, name } = await map.jsonValue()
  await map.dispose()
  await page.waitForFunction(
    () => document.querySelector('#mobile-map-select')?.disabled === false,
  )
  await page
    .locator('#mobile-map-select')
    .selectOption(String(index), { force: true })
  await page.waitForFunction(
    (title) => goonkMobileState.selectedMap === title,
    name,
  )
  if (variant === 'team-ai') {
    await command(page, 25, 4)
    await page.waitForFunction(() => goonkMobileState.difficulty === 4)
  }
  const options = specialScenarios[variant]?.options ?? [84, 85, 86, 87, 89, 90]
  if (!variant)
    options.push(...(language === 'en' ? [82, 83, 88, 91] : [80, 81]))
  await command(page, 109, 0, 0)
  await page.waitForFunction(() => goonkMobileState.wogOptions?.[0] === 0)
  for (const option of options) {
    await command(page, 109, option, 1)
    await page.waitForFunction(
      (index) => goonkMobileState.wogOptions?.[index] === 1,
      option,
    )
  }
  await page.locator('.lobby-footer [data-ui="begin"]').click()
  if (warehouseImport) await acknowledgeWarehouseIntroduction(page)
  await waitForMap(page, startupTimeout)
}

async function acknowledgeWarehouseIntroduction(page) {
  for (let count = 0; count < 12; ++count) {
    const snapshot = await page.waitForFunction(() => {
      const state = goonkMobileState
      if (state.mode === 'map' && state.turn) return { finished: true }
      const dialog = state.dialogPresentation
      return (
        dialog?.queryId === -1 &&
        !dialog.cancel && {
          token: state.windowToken,
          text: dialog.lines?.join(' ') ?? '',
        }
      )
    })
    const status = await snapshot.jsonValue()
    await snapshot.dispose()
    if (status.finished) return
    await page
      .locator('.dialog-presentation:visible [data-dialog-confirm]')
      .tap()
    await page.waitForFunction(
      ({ token, text }) =>
        goonkMobileState.windowToken !== token ||
        goonkMobileState.dialogPresentation?.lines?.join(' ') !== text,
      status,
    )
  }
  throw new Error('The imported map introduction did not finish')
}

async function verifyHero(page, language) {
  await command(page, 55)
  await page.waitForFunction(() => goonkMobileState.mode === 'hero')
  const { experience, upgraded } = await page.evaluate(() => ({
    experience: goonkMobileState.heroWindow.experience,
    upgraded: goonkMobileState.armies
      .flatMap((army) => army.slots)
      .find((unit) => unit?.key === 'core:marksman'),
  }))
  assert.equal(upgraded.shots, 12)
  assert.equal(upgraded.damageMax, 5)
  await selectHeroTab(page, 'skills')
  const order = page.locator('[data-hero-espionage]')
  assert.equal(
    await order.textContent(),
    language === 'fr' ? 'Donner des ordres à l’espion' : 'Give spy orders',
  )
  await order.tap()
  const notice = await expectDialog(
    page,
    language === 'fr' ? /formera un espion/ : /will train a spy/,
  )
  await notice.locator('[data-dialog-confirm]').tap()
  await page.waitForFunction(() => goonkMobileState.mode === 'hero')
  await command(page, 63)
  await waitForMap(page)
  return experience
}

const requested = process.env.GOONK_CASES?.split(',')
const selected = suites.filter(
  ({ variant, language }) =>
    !requested || requested.includes(variant ?? language),
)
assert.ok(selected.length, 'At least one named native scenario must run')
const failures = []
for (const suite of selected) {
  const browser = await suite.browser.launch({ headless: true })
  const page = await browser.newPage({
    viewport: suite.viewport,
    hasTouch: true,
  })
  page.setDefaultTimeout(30_000)
  const errors = []
  const requestFailures = []
  const navigations = []
  page.on('framenavigated', (frame) => {
    if (frame === page.mainFrame()) navigations.push(frame.url())
  })
  page.on('crash', () => errors.push('Browser page crashed'))
  page.on('requestfailed', (request) => {
    const url = new URL(request.url())
    requestFailures.push([url.pathname, request.failure()?.errorText])
  })
  page.on('pageerror', (error) => errors.push(error.stack ?? error.message))
  page.on('console', (message) => {
    if (message.type() !== 'error') return
    const output = message.text()
    if (
      /^Unable to complete chain\. Expected hero .+ to arrive to \(.+\) but he is at \(.+\)$/.test(
        output,
      ) ||
      output ===
        'Viewport argument key "interactive-widget" not recognized and ignored.' ||
      /^Unable to play sound file BUTTON , error No free/.test(output) ||
      (suite.variant === 'warehouses' &&
        /^Cannot pick native hero for \w+\. Picking any\.\.\.$/.test(output))
    ) {
      console.warn(output)
      return
    }
    const location = message.location()
    errors.push({ output, location })
  })
  try {
    await start(page, suite.language, suite.variant)
    if (suite.variant) {
      await specialScenarios[suite.variant].verify(page, command)
      assert.deepEqual(errors, [])
      console.log(`PASS classic gameplay ${suite.variant}`)
      continue
    }
    const experience = await verifyHero(page, suite.language)
    await verifyRemoteVisit(page, command, suite.language, experience)
    await verifyMarket(page, command, suite.language)
    await verifyTraining(page, command, suite.language)
    if (suite.language === 'en') {
      await verifyFleeLoot(page, command, mapTile)
      await verifyKarmicBattle(page, command, mapTile)
      console.log(`Bounty posted on day ${await verifyBounty(page, command)}`)
    } else {
      await verifyMachineCapture(page, command, mapTile)
      console.log(
        `Gem mine produced for ${await verifyLimitedMine(page, command)} days`,
      )
    }
    assert.deepEqual(errors, [])
    console.log(
      `PASS ${suite.browser.name()} ${suite.language} classic gameplay`,
    )
  } catch (error) {
    failures.push(suite.variant ?? suite.language)
    console.error(
      `FAIL classic gameplay ${suite.variant ?? suite.language}`,
      error,
      await page
        .evaluate(() => ({
          mode: window.goonkMobileState?.mode,
          startupError: window.goonkEngineStartupError,
          recovery: window.goonkSessionRecovery,
          started: !!window.Module?.calledRun,
          dialog: window.goonkMobileState?.dialogPresentation,
          battle:
            window.goonkMobileState?.mode === 'battle'
              ? {
                  active: goonkMobileState.activeUnit?.key,
                  canAct: goonkMobileState.canAct,
                  canAutoCombat: goonkMobileState.canAutoCombat,
                  tactics: goonkMobileState.tacticsMode,
                  stacks: goonkMobileState.battleUnits?.map(
                    ({ key, count, enemy }) => [key, count, enemy],
                  ),
                }
              : undefined,
          visible: document.body.innerText.trim().slice(0, 360),
        }))
        .catch((cause) => ({ evaluationError: String(cause) })),
      errors.slice(-12),
      requestFailures.slice(-12),
      navigations.slice(-6),
    )
  } finally {
    await browser.close()
  }
}
assert.deepEqual(failures, [], 'Every selected native scenario must pass')
