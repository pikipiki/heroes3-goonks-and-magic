import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { screenCases, stateFor } from './material-screen-cases.mjs'
import {
  elementReference,
  forEachBrowser,
  openEngineBridge,
  savedLanguage,
  eventually,
  visibleBox,
} from './engine-bridge-fixture.mjs'

const markup = `<script>addEventListener("inspect",()=>{const {top,bottom}=document.querySelector("[role=dialog] [data-ui-main-panel]").getBoundingClientRect();reportEngineCall("panel",[top,bottom]);});</script>`
const output = process.env.REVIEW_OUTPUT || '/tmp/goonk-weekly-context308'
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
const labels = {
  fr: {
    menu: 'Menu du jeu',
    kingdom: 'Ressources du royaume',
    available: 'Ressources disponibles',
    calendar: /Recrues dans 7 jours$/,
    sheet: 'Recrues de la semaine',
    close: 'Fermer',
    recruits: 'Recrues',
    delay: '7 j',
  },
  en: {
    menu: 'Game menu',
    kingdom: 'Kingdom resources',
    available: 'Available resources',
    calendar: /Recruits in 7 days$/,
    sheet: 'Weekly recruits',
    close: 'Close',
    recruits: 'Recruits',
    delay: '7d',
  },
}

async function assertBalances(list) {
  const cells = await list.getByRole('listitem', { includeHidden: true }).all()
  const balances = await Promise.all(
    cells.map(async (cell) => {
      const quantity = cell.getByText(/^[\d\s,]+$/u)
      const text = await quantity.innerText()
      const bounds = await visibleBox(quantity, 'The quantity is visible')
      const column = await visibleBox(cell, 'The resource is visible')
      return {
        amount: Number(text.replace(/[\s,]/gu, '')),
        fits: bounds.x >= column.x - 1 && bounds.right <= column.right + 1,
      }
    }),
  )
  assert.deepEqual(
    balances,
    highBalances.map((amount) => ({ amount, fits: true })),
  )
}

async function assertPortrait(page, sheet, text) {
  const header = await visibleBox(
    sheet.getByRole('heading', { name: text.sheet, exact: true }),
    'The title is visible',
  )
  const close = await visibleBox(
    sheet.getByRole('button', { name: text.close, exact: true }),
    'The close control is visible',
  )
  const headerTop = Math.min(header.y, close.y)
  for (const entry of [text.menu, text.kingdom, text.calendar]) {
    const box = await visibleBox(
      page.getByLabel(entry, { exact: true }),
      'The kingdom bar remains visible in portrait',
    )
    assert(headerTop >= box.bottom, `${entry} stays above the sheet`)
  }
  const body = await visibleBox(
    sheet.getByRole('complementary'),
    'The town summary is visible',
  )
  assert(body.y >= Math.max(header.bottom, close.bottom) - 1)
  assert.equal(await sheet.getByLabel(text.available).count(), 0)
  await assertBalances(page.getByLabel(text.kingdom, { exact: true }))
}

async function assertScrollsFrom(page, row, position) {
  const before = await visibleBox(row, 'The last row is laid out')
  await page.mouse.move(position.x, position.y)
  await page.mouse.wheel(0, 40)
  await eventually(
    () => row.boundingBox(),
    (box) => box.y < before.y,
    `The roster scrolls from ${position.x},${position.y}`,
  )
}

async function assertLandscape(page, sheet, text, viewport) {
  const header = [
    sheet.getByRole('heading', { name: text.sheet, exact: true }),
    sheet.getByRole('button', { name: text.close, exact: true }),
    sheet.getByRole('list', { name: text.available, exact: true }),
    sheet.getByText(text.recruits, { exact: true }),
    sheet.getByText(text.delay, { exact: true }),
  ]
  const boxes = await Promise.all(
    header.map((entry) => visibleBox(entry, 'The rail entry is visible')),
  )
  const railLeft = Math.min(...boxes.map((box) => box.x))
  const body = await visibleBox(sheet.getByRole('table'), 'Roster table')
  const placement = JSON.stringify({ boxes, body })
  assert(railLeft > viewport.width / 2, placement)
  assert(body.right <= railLeft + 1, placement)
  assert(body.y < 16, placement)
  await assertBalances(
    sheet.getByRole('list', { name: text.available, exact: true }),
  )
  if (viewport.height >= 500) return
  const lastRow = sheet.getByRole('row').last()
  const middle = body.x + body.width / 2
  await assertScrollsFrom(page, lastRow, { x: middle, y: 16 })
  await assertScrollsFrom(page, lastRow, { x: middle, y: viewport.height - 16 })
}

async function verifyRoster({ page, bridge, viewport, language, name }) {
  const text = labels[language]
  const calendar = page.getByRole('button', { name: text.calendar })
  await bridge.replace(state)
  await calendar.tap()
  const sheet = page.getByRole('dialog', { name: text.sheet, exact: true })
  await sheet.getByRole('table').waitFor()
  const close = sheet.getByRole('button', { name: text.close, exact: true })
  await close.tap({ trial: true })
  const closeBox = await visibleBox(close, 'The close control is visible')
  assert(closeBox.width >= 48 && closeBox.height >= 48)
  assert.equal(await sheet.getByRole('rowheader').count(), 7)
  assert.equal(
    await sheet.getByRole('button').count(),
    1,
    'Closing is the only header action, without a Back button',
  )
  await page.screenshot({
    animations: 'disabled',
    path: join(output, `${name}-${language}-${viewport.width}-weekly.png`),
  })
  if (viewport.width < viewport.height) await assertPortrait(page, sheet, text)
  else {
    await assertLandscape(page, sheet, text, viewport)
    await bridge.emit('inspect')
    const [top, bottom] = bridge.recorded('panel').at(-1)
    assert(
      top < 16 && bottom > viewport.height - 16,
      `The panel fills the height ${JSON.stringify({ viewport, top, bottom })}`,
    )
  }
  await close.tap()
  await sheet.waitFor({ state: 'hidden' })
  await calendar.waitFor()
  await bridge.settle()
  assert.deepEqual(
    bridge.commands(88).map(([, argument]) => argument),
    [1, 0],
  )
}

async function verifyCalendarRemount(page, bridge, language) {
  const calendar = page.getByRole('button', { name: labels[language].calendar })
  const previous = await elementReference(calendar)
  const place = await visibleBox(calendar, 'The calendar is visible')
  await bridge.replace({ ...state, day: 0 })
  await calendar.waitFor({ state: 'detached' })
  await page.touchscreen.tap(
    place.x + place.width / 2,
    place.y + place.height / 2,
  )
  await bridge.replace(state)
  await calendar.waitFor()
  assert.equal(await calendar.count(), 1)
  assert.notEqual(await elementReference(calendar), previous)
  assert.equal(await calendar.getAttribute('aria-expanded'), 'false')
  assert.equal(await page.getByRole('dialog').count(), 0)
  assert.deepEqual(
    bridge.commands(88).map(([, argument]) => argument),
    [1, 0],
  )
}

async function verifyIsolatedRoster({ browser, name, language, viewport }) {
  const context = await browser.newContext({
    viewport,
    hasTouch: true,
    serviceWorkers: 'block',
    storageState: savedLanguage(language),
  })
  try {
    const page = await context.newPage()
    page.setDefaultTimeout(15000)
    const bridge = await openEngineBridge(page, { markup })
    await verifyRoster({ page, bridge, viewport, language, name })
    await verifyCalendarRemount(page, bridge, language)
    assert.deepEqual(bridge.errors, [])
  } catch (error) {
    throw new Error(
      `${name} ${language} ${viewport.width}×${viewport.height}: weekly roster failed`,
      { cause: error },
    )
  } finally {
    await context.close()
  }
}

mkdirSync(output, { recursive: true })
await forEachBrowser(async ({ name, browser }) => {
  for (const language of ['fr', 'en'])
    for (const viewport of viewports) {
      console.log(
        `${name} ${language} ${viewport.width}×${viewport.height}: checking weekly roster`,
      )
      await verifyIsolatedRoster({ browser, name, language, viewport })
    }
  console.log(
    `PASS ${name}: weekly roster layout, open/close and calendar remount in FR and EN`,
  )
})
