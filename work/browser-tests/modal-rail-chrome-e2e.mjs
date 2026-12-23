import assert from 'node:assert/strict'
import {
  assertInside,
  containerBox,
  elementReference,
  eventually,
  focusedElement,
  forEachBrowser,
  openEngineBridge,
  savedLanguage,
} from './engine-bridge-fixture.mjs'
import {
  bottom,
  hallState,
  right,
  steadyBox,
} from './recruitment-hall-fixture.mjs'

const border = 1
const sizes = [
  { width: 716, height: 279 },
  { width: 844, height: 390 },
]
const wealth = [99999, 99999, 99999, 99999, 99999, 99999, 99999999, 99999]
const words = {
  en: {
    sheet: 'Creature overview',
    menu: /^Heroes Goonk$/,
    close: 'Close',
    purse: 'Available resources',
    column: ['Wood', 'Sulfur', 'Gold'],
    spent: 'Gold : 99,999,974',
  },
  fr: {
    sheet: 'Aperçu de la créature',
    menu: /^(Heroes|Héros) Goonk$/,
    close: 'Fermer',
    purse: 'Ressources disponibles',
    column: ['Bois', 'Soufre', 'Or'],
    spent: /^Or : 99\s999\s974$/,
  },
}
const near = (first, second) => Math.abs(first - second) < 1

function railControls(page, text) {
  const sheet = page.getByRole('dialog', { name: text.sheet })
  const purse = sheet.getByRole('list', { name: text.purse })
  return {
    page,
    text,
    sheet,
    purse,
    items: purse.getByRole('listitem'),
    menu: sheet.getByRole('button', { name: 'Menu', exact: true }),
    close: sheet.getByRole('button', { name: text.close, exact: true }),
    title: sheet.getByRole('heading', { level: 2 }),
    band: () => containerBox(sheet, new RegExp('list "' + text.purse)),
  }
}

async function checkPurse({ items, purse, close, text }) {
  assert.equal(await items.count(), 8, 'Every resource is in the sheet')
  const cross = await close.boundingBox()
  const amounts = await items.getByText(/^99[\d\s,]+$/).all()
  assert.equal(amounts.length, 8)
  for (const amount of amounts)
    assert(
      right(await amount.boundingBox()) <= cross.x - 3,
      'Amounts stay clear of Close',
    )
  const icons = await Promise.all(
    text.column.map((name) =>
      purse
        .getByRole('listitem', { name: name + ' :' })
        .getByRole('presentation', { includeHidden: true })
        .boundingBox(),
    ),
  )
  assert(
    icons.every((icon) => near(icon.x, icons[0].x)),
    'The three rows share their left column',
  )
}

async function checkGeometry({ sheet, menu, close, title, band }, size) {
  const [surface, opener, cross, heading, chrome] = await Promise.all([
    ...[sheet, menu, close, title].map((part) => part.boundingBox()),
    band(),
  ])
  assert.equal(chrome.height, 56, 'The band keeps its 56 px')
  assert.equal(chrome.y - surface.y, border, 'The band starts at the border')
  assert.equal(right(surface) - right(chrome), border)
  assert(heading.y >= bottom(chrome) - 1, 'The title is below the band')
  assert(near(right(chrome) - right(cross), 4), 'Close ends the band')
  assert(near(opener.x - chrome.x, 4), 'Menu starts the band')
  for (const control of [opener, cross]) {
    assert.deepEqual([control.width, control.height], [48, 48])
    assertInside(control, chrome, 'The control is in the band')
    assertInside(control, { x: 0, y: 0, ...size }, 'The control is visible')
  }
}

async function checkKeyboard({ page, menu, close, text, sheet }) {
  await menu.focus()
  await page.keyboard.press('Tab')
  assert.equal(
    (await focusedElement(page)).split(' [')[0],
    `button "${text.close}"`,
    'Close follows Menu',
  )
  await page.keyboard.press('Tab')
  const wrapped = await elementReference(
    sheet.getByRole('button', { name: /Paingpaing, form/ }).first(),
  )
  assert(
    (await focusedElement(page)).includes(`[ref=${wrapped}]`),
    'Focus returns to the first visible control',
  )
  assert(await close.isVisible())
}

async function checkSpending({ bridge, purse, sheet, close, text, band }) {
  const before = [await elementReference(sheet), await elementReference(close)]
  const geometry = [await band(), await close.boundingBox()]
  await bridge.patch({
    resources: wealth.with(6, wealth[6] - 25),
  })
  await purse.getByRole('listitem', { name: text.spent }).waitFor()
  assert.deepEqual(
    [await elementReference(sheet), await elementReference(close)],
    before,
    'Spending keeps the same controls',
  )
  assert.deepEqual([await band(), await close.boundingBox()], geometry)
}

async function checkMenu({ page, menu, text }) {
  await menu.click()
  const gameMenu = page.getByRole('dialog', { name: text.menu })
  await gameMenu.waitFor()
  await page.keyboard.press('Escape')
  await gameMenu.waitFor({ state: 'hidden' })
  await eventually(
    () => focusedElement(page),
    (focused) => focused.startsWith('button "Menu"'),
    'Closing the menu gives the focus back',
  )
}

async function checkClose({ page, bridge, close, sheet }) {
  await bridge.clear()
  await close.focus()
  await page.keyboard.press('Enter')
  await bridge.lastCommand([43])
  assert.equal(bridge.commands().length, 1, 'Close leaves once')
  await bridge.replace({ mode: 'map', resources: wealth, turn: true })
  await sheet.waitFor({ state: 'detached' })
}

await forEachBrowser(async ({ name, browser }) => {
  for (const [language, text] of Object.entries(words)) {
    const page = await browser.newPage({
      hasTouch: true,
      storageState: savedLanguage(language),
    })
    const bridge = await openEngineBridge(page)
    const journey = { bridge, ...railControls(page, text) }
    for (const size of sizes) {
      await page.setViewportSize(size)
      await bridge.replace({ ...hallState, resources: wealth })
      await steadyBox(bridge, journey.close)
      await checkPurse(journey)
      await checkGeometry(journey, size)
      await checkKeyboard(journey)
      await checkSpending(journey)
      await checkMenu(journey)
      await checkClose(journey)
    }
    assert.deepEqual(bridge.errors, [])
    await page.close()
  }
  console.log('PASS', name, 'sheet rail, resources, keyboard, menu and close')
})
