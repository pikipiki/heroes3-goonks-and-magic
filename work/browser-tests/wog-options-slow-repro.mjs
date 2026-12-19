import { writeFileSync } from 'node:fs'
import { chromium, webkit } from 'playwright-core'
import { silenceTestAudio } from './silent-audio.mjs'

const origin = process.env.GOONK_TEST_ORIGIN ?? 'http://127.0.0.1:8783'
const optionDelay = Number(process.env.WOG_DELAY_MS ?? 6000)
const idleDuration = Number(process.env.WOG_IDLE_MS ?? 60000)
const report = process.env.WOG_REPORT ?? '/tmp/wog-options-slow-repro.json'
const engines = { chromium, webkit }
const engine = process.env.WOG_ENGINE ?? 'chromium'
const browser = await engines[engine].launch({
  headless: true,
  executablePath: engine === 'chromium' ? process.env.CHROME_PATH : undefined,
})
const log = []
const startedAt = Date.now()
let loads = 0

function record(kind, data) {
  const entry = {
    seconds: Math.round((Date.now() - startedAt) / 1000),
    kind,
    data,
  }
  log.push(entry)
  console.log(JSON.stringify(entry))
}

function snapshot(page) {
  return page.evaluate(() => ({
    wasmHeapBytes: window.Module?.HEAP8?.buffer?.byteLength,
    javascriptHeapBytes: performance.memory?.usedJSHeapSize,
    mode: window.goonkMobileState?.mode,
    choices: window.goonkMobileState?.wogOptions,
  }))
}

try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
  })
  page.on('load', () => record('load', ++loads))
  page.on('crash', () => record('crash'))
  page.on('pageerror', (error) => record('pageerror', error.message))
  page.on('console', (message) => {
    const type = message.type()
    const content = message.text()
    if (
      ['error', 'warning'].includes(type) ||
      /abort|memory|reload|restart|OOM/i.test(content)
    ) {
      record('console.' + type, content.slice(0, 300))
    }
  })
  await silenceTestAudio(page)
  await page.goto(origin + '/game.html?mobile=1')
  await page.waitForFunction(
    () =>
      window.goonkMobileState?.mode === 'menu' &&
      window.goonkSessionRecovery?.phase === 'done',
    undefined,
    { timeout: 150_000 },
  )
  await page.locator('[data-action="20"]').tap()
  await page.waitForFunction(
    () => {
      const state = window.goonkMobileState
      return (
        state.mode === 'lobby' &&
        state.lobbyReady &&
        state.wogOptionsEditable &&
        state.selectedMap
      )
    },
    undefined,
    { timeout: 150_000 },
  )
  record('lobby', await snapshot(page))
  await page.locator('.wog-options [data-ui-accordion-summary]').tap()
  await page.locator('.wog-options .MuiCollapse-entered').waitFor()
  const enabledChoices = page.locator('input[data-wog-option][value="1"]')
  const indexes = await enabledChoices.evaluateAll((inputs) =>
    inputs.map((input) => Number(input.dataset.wogOption)),
  )
  for (const index of indexes) {
    const option = page.locator(`input[data-wog-option="${index}"][value="1"]`)
    const selected = await option.isChecked()
    if (!selected) {
      await option.locator('xpath=ancestor::label[1]').tap()
      await page.waitForFunction(
        (choice) => window.goonkMobileState.wogOptions[choice] === 1,
        index,
        { timeout: 20_000 },
      )
    }
    record('acknowledged', { index, ...(await snapshot(page)) })
    await page.waitForTimeout(optionDelay)
  }
  record('allSet', await snapshot(page))
  for (let elapsed = 0; elapsed < idleDuration; elapsed += 15_000) {
    await page.waitForTimeout(Math.min(15_000, idleDuration - elapsed))
    record('idle', await snapshot(page))
  }
} catch (error) {
  record('fatal', error.message)
  process.exitCode = 1
} finally {
  writeFileSync(report, JSON.stringify({ loads, log }, null, 2) + '\n')
  await browser.close()
}
