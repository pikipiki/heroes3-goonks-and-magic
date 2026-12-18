import assert from 'node:assert/strict'
import { mkdirSync, existsSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { chromium, webkit } from 'playwright-core'
import { finishMatrixTransitions } from './material-audit.mjs'
import { screenCases, stateFor } from './material-screen-cases.mjs'
import { silenceTestAudio } from './silent-audio.mjs'

const output = process.env.REVIEW_OUTPUT || '/tmp/goonk-weekly-context308'
const fixture = 'http://localhost/weekly-fixture?mobile=1'
const viewports = [
  { width: 320, height: 568 },
  { width: 390, height: 844 },
  { width: 716, height: 279 },
  { width: 844, height: 390 },
  { width: 1180, height: 820 },
]
const town = stateFor(
  screenCases.find(([screen]) => screen === 'weekly-roster-town'),
)
const highBalances = [99999, 99999, 99999, 99999, 99999, 99999, 99999999, 99999]
const state = { ...town, day: 1, resources: highBalances }

async function routeFixture(page) {
  await silenceTestAudio(page)
  await page.route('**/web/**', (route) => {
    const file = resolve(
      'web',
      new URL(route.request().url()).pathname.split('/web/')[1],
    )
    return existsSync(file) ? route.fulfill({ path: file }) : route.abort()
  })
  await page.route('**/opfs-worker.js', (route) =>
    route.fulfill({
      contentType: 'text/javascript',
      body: 'export const opfsList=async()=>({}),opfsUnlink=async()=>{},opfsFlush=async()=>{};',
    }),
  )
  await page.route(fixture, (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
      <link rel="stylesheet" href="/web/mobile.css">
      <link rel="stylesheet" href="/web/h3-theme.css">
      <link rel="stylesheet" href="/web/mobile-upgrade.css">
      <link rel="stylesheet" href="/web/game-menu.css">
      <canvas id="canvas" width="800" height="600"></canvas>
      <script>window.calls=[];window.Module={_vcmiMobileEnable(){},_vcmiMobileCommand(...args){calls.push(args)},_vcmiMobilePointer(){}}</script>
      <script type="module" src="/web/mobile.mjs"></script>
      <script type="module" src="/web/game-menu.mjs"></script>`,
    }),
  )
}

async function assertBalances(strip) {
  const balances = await strip
    .locator('.mobile-resource')
    .evaluateAll((cells) =>
      cells.map((cell) => {
        const quantity = cell.querySelector('.resource-quantity')
        const range = document.createRange()
        range.selectNodeContents(quantity)
        const bounds = range.getBoundingClientRect()
        const column = cell.getBoundingClientRect()
        return {
          text: quantity.textContent,
          fits:
            bounds.left >= column.left - 1 && bounds.right <= column.right + 1,
        }
      }),
    )
  assert.deepEqual(
    balances.map(({ text }) => Number(text.replace(/[\s,]/gu, ''))),
    highBalances,
  )
  assert(
    balances.every(({ fits }) => fits),
    JSON.stringify(balances),
  )
}

async function assertPlacement(page, viewport, language) {
  const sheet = page.locator('.mobile-sheet:visible:has(.weekly-roster)')
  const header = sheet.locator('.sheet-head')
  const body = sheet.locator('[data-ui-main-panel]')
  const close = header.locator('[data-ui="close-sheet"]')
  await Promise.all([header.waitFor(), close.waitFor(), body.waitFor()])
  const [headerBounds, closeBounds, bodyBounds] = await Promise.all([
    header.boundingBox(),
    close.boundingBox(),
    body.boundingBox(),
  ])
  assert(
    headerBounds && closeBounds && bodyBounds,
    JSON.stringify({ headerBounds, closeBounds, bodyBounds }),
  )
  assert(closeBounds.width >= 48 && closeBounds.height >= 48)
  assert.equal(await sheet.locator('tbody tr').count(), 7)
  assert.equal(await sheet.locator('[data-ui="sheet-back"]:visible').count(), 0)
  assert.equal(await sheet.locator('.ui-modal-rail-chrome:visible').count(), 0)
  if (viewport.width < viewport.height) {
    const menu = page.locator('.mobile-top')
    await menu.waitFor()
    const menuBounds = await menu.boundingBox()
    assert(menuBounds, 'The kingdom bar remains visible in portrait')
    assert(headerBounds.y >= menuBounds.y + menuBounds.height)
    assert(bodyBounds.y >= headerBounds.y + headerBounds.height - 1)
    assert.equal(
      await header.locator('.ui-purchase-resources:visible').count(),
      0,
    )
    await assertBalances(page.locator('.mobile-top > .mobile-resources'))
  } else {
    assert(headerBounds.x > viewport.width / 2)
    assert(bodyBounds.x + bodyBounds.width <= headerBounds.x + 1)
    assert(
      bodyBounds.y < 16 &&
        bodyBounds.y + bodyBounds.height > viewport.height - 16,
    )
    if (viewport.height < 500) {
      assert(
        await body.evaluate((panel) => panel.scrollHeight > panel.clientHeight),
      )
    }
    const calendar = header.locator('.ui-header-calendar:visible')
    assert.match(
      await calendar.innerText(),
      language === 'fr' ? /Recrues\s+7 j/ : /Recruits\s+7d/,
    )
    await assertBalances(header.locator('.ui-purchase-resources'))
  }
}

async function verifyRoster(page, viewport, language, browserName) {
  await page.setViewportSize(viewport)
  await page.goto(fixture)
  await page.locator('#game-menu-toggle').waitFor({ state: 'visible' })
  await page.evaluate(
    async ({ currentLanguage, currentState }) => {
      const { setLanguage } = await import('/web/i18n.mjs')
      setLanguage(currentLanguage)
      dispatchEvent(new CustomEvent('goonk-state', { detail: currentState }))
    },
    { currentLanguage: language, currentState: state },
  )
  await page.locator('.mobile-calendar').tap()
  await page.locator('.weekly-roster table').waitFor({ state: 'visible' })
  await page.evaluate(() => document.fonts.ready)
  await finishMatrixTransitions(page, 'weekly-roster-town')
  await assertPlacement(page, viewport, language)
  await page.screenshot({
    animations: 'disabled',
    path: join(
      output,
      `${browserName}-${language}-${viewport.width}-weekly.png`,
    ),
  })
  await page.locator('.mobile-sheet [data-ui="close-sheet"]:visible').tap()
  await page.locator('.weekly-roster table').waitFor({ state: 'hidden' })
  assert.deepEqual(
    await page.evaluate(() =>
      window.calls
        .filter(([command]) => command === 88)
        .map(([, argument]) => argument),
    ),
    [1, 0],
  )
}

async function verifyCalendarRemount(page) {
  const calendar = page.locator('.mobile-calendar')
  const previous = await calendar.elementHandle()
  await page.evaluate((currentState) => {
    dispatchEvent(
      new CustomEvent('goonk-state', {
        detail: { ...currentState, day: 0 },
      }),
    )
  }, state)
  await calendar.waitFor({ state: 'detached' })
  await previous.evaluate((button) => button.click())
  await page.evaluate((currentState) => {
    dispatchEvent(new CustomEvent('goonk-state', { detail: currentState }))
  }, state)
  await calendar.waitFor({ state: 'visible' })
  assert.equal(await calendar.count(), 1)
  assert.equal(await previous.evaluate((button) => button.isConnected), false)
  assert.equal(await calendar.getAttribute('aria-expanded'), 'false')
  assert.deepEqual(
    await page.evaluate(() =>
      window.calls
        .filter(([command]) => command === 88)
        .map(([, argument]) => argument),
    ),
    [1, 0],
  )
}

async function verifyIsolatedRoster(browser, browserName, language, viewport) {
  const context = await browser.newContext({
    hasTouch: true,
    serviceWorkers: 'block',
  })
  try {
    const page = await context.newPage()
    page.setDefaultTimeout(15000)
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    await routeFixture(page)
    await verifyRoster(page, viewport, language, browserName)
    await verifyCalendarRemount(page)
    assert.deepEqual(errors, [])
  } catch (error) {
    throw new Error(
      `${browserName} ${language} ${viewport.width}×${viewport.height}: weekly roster failed`,
      { cause: error },
    )
  } finally {
    await context.close()
  }
}

mkdirSync(output, { recursive: true })
for (const [browserName, engine] of Object.entries({ chromium, webkit })) {
  const browser = await engine.launch({ headless: true })
  try {
    for (const language of ['fr', 'en']) {
      for (const viewport of viewports) {
        console.log(
          `${browserName} ${language} ${viewport.width}×${viewport.height}: checking weekly roster`,
        )
        await verifyIsolatedRoster(browser, browserName, language, viewport)
      }
    }
  } finally {
    await browser.close()
  }
  console.log(
    `PASS ${browserName}: weekly roster layout, open/close and calendar remount in FR and EN`,
  )
}
