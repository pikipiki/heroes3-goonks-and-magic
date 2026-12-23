import assert from 'node:assert/strict'
import {
  assertInside,
  eventually,
  focusedElement,
  forEachBrowser,
  openEngineBridge,
  savedLanguage,
} from './engine-bridge-fixture.mjs'

const sizes = [
  { width: 316, height: 740 },
  { width: 320, height: 740 },
  { width: 360, height: 740 },
  { width: 390, height: 844 },
  { width: 430, height: 873 },
  { width: 844, height: 390 },
  { width: 716, height: 279 },
]
const wording = {
  fr: {
    actions: ['Construire', 'Retour', 'Autres actions'],
    menu: [
      'Recrutement',
      'Armées',
      'Recruter des héros',
      'Guilde des mages',
      'Marché',
      'Baliste',
    ],
  },
  en: {
    actions: ['Build', 'Back', 'More actions'],
    menu: [
      'Recruitment hall',
      'Armies',
      'Recruit heroes',
      'Mage guild',
      'Marketplace',
      'Ballista',
    ],
  },
}
const town = {
  mode: 'town',
  turn: true,
  townId: 1,
  townName: 'Castle',
  townFaction: 'core:castle',
  resources: [20, 15, 20, 10, 10, 10, 20000, 0],
  buildings: [{ id: 16, key: 'core:blacksmith', built: true }],
}
const right = (box) => box.x + box.width
const bottom = (box) => box.y + box.height
const boxes = (locators) =>
  Promise.all(locators.map((locator) => locator.boundingBox()))

function checkDock(dock, size) {
  const label = JSON.stringify({ size, dock })
  const screen = { x: 0, y: 0, ...size }
  for (const [index, box] of dock.entries()) {
    assertInside(box, screen, 'The action stays on the screen')
    assert.equal(box.height, 48, 'Actions are 48 pixels high ' + label)
    assert(
      Math.abs(box.width - dock[0].width) < 1,
      'The three town actions have equal widths ' + label,
    )
    if (!index) continue
    const former = dock[index - 1]
    if (size.height > size.width) {
      assert.equal(box.y, former.y, 'Actions share a row ' + label)
      assert(box.x >= right(former), 'Actions never overlap ' + label)
    } else assert(box.y >= bottom(former), 'Actions are stacked ' + label)
  }
}

const focusReaches = (page, name) =>
  eventually(
    () => focusedElement(page),
    (line) => line.includes(`"${name}"`),
    'The keyboard reaches ' + name,
  )

async function order({ bridge, item, command }) {
  await bridge.clear()
  await item.tap()
  await bridge.lastCommand(command)
  assert.equal(bridge.commands().length, 1, 'One command for one action')
  await item.waitFor({ state: 'detached' })
}

async function checkMenu({ page, bridge, more, names, size }) {
  const screen = { x: 0, y: 0, ...size }
  const anchor = await more.boundingBox()
  await more.tap()
  const items = page.getByRole('menuitem')
  await items.first().waitFor()
  assert.deepEqual(
    (await items.allTextContents()).map((text) => text.trim()),
    names,
  )
  const [row, picture, text] = await boxes([
    items.first(),
    items.first().getByRole('presentation', { includeHidden: true }),
    items.first().getByText(names[0]),
  ])
  const middle = (box) => box.y + box.height / 2
  assert(row.height >= 48 && right(picture) <= text.x)
  assert(Math.abs(middle(picture) - middle(text)) < 2, 'Icon and name align')
  await items.first().focus()
  await page.keyboard.press('End')
  await focusReaches(page, names.at(-1))
  const last = await items.last().boundingBox()
  assertInside(last, screen, 'The last action scrolls into view')
  assert(bottom(last) <= anchor.y + 1, 'The menu opens above its button')
  await order({ bridge, item: items.last(), command: [39, 16] })
  await more.tap()
  await order({ bridge, item: items.first(), command: [54] })
}

await forEachBrowser(async ({ name, browser }) => {
  for (const [language, { actions, menu }] of Object.entries(wording)) {
    const context = await browser.newContext({
      hasTouch: true,
      storageState: savedLanguage(language),
    })
    const page = await context.newPage()
    const bridge = await openEngineBridge(page)
    const machine = { key: 'core:ballista', name: menu.at(-1) }
    const dock = page.getByRole('navigation').getByRole('button')
    for (const size of sizes) {
      await page.setViewportSize(size)
      await bridge.replace({ mode: 'map', turn: true })
      await bridge.replace({ ...town, townWarMachine: machine })
      const buttons = actions.map((label) =>
        page.getByRole('button', { name: label, exact: true }),
      )
      await buttons[0].waitFor()
      assert.equal(await dock.count(), actions.length)
      checkDock(await boxes(buttons), size)
      await checkMenu({ page, bridge, more: buttons[2], names: menu, size })
    }
    assert.deepEqual(bridge.errors, [])
    await context.close()
  }
  console.log('PASS', name, 'equal town actions and one command per menu row')
})
