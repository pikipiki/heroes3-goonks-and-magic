import assert from 'node:assert/strict'
import {
  assertInside,
  colourSpread,
  forEachBrowser,
  openEngineBridge,
  savedLanguage,
} from './engine-bridge-fixture.mjs'

const sizes = [
  { width: 390, height: 844 },
  { width: 844, height: 390 },
  { width: 1024, height: 768 },
  { width: 1180, height: 820 },
  { width: 568, height: 320 },
  { width: 667, height: 280 },
  { width: 320, height: 740 },
]
const amulet = {
  name: 'Amulet',
  icon: 1,
  description: 'Increases the hero’s primary skills.',
  movable: true,
}
const slots = Array.from({ length: 19 }, (_unused, slot) => ({
  slot,
  ...(slot === 2 ? amulet : {}),
}))
const hero = (moving = false) => ({
  mode: 'hero',
  turn: true,
  heroName: 'Assis',
  heroId: 1,
  resources: [1, 2, 3, 4, 5, 6, 200],
  day: 19,
  heroWindow: {
    owned: true,
    name: 'Assis',
    className: 'Heretic',
    commanderIcon: 0,
    level: 3,
    mana: 3,
    manaLimit: 10,
    primarySkills: [3, 1, 3, 1],
    portrait: { x: 0, y: 0, w: 58, h: 64 },
    slots,
    backpack: [{ slot: 19, allowed: moving }],
    ...(moving ? { picked: { name: 'Amulet', icon: 1 } } : {}),
  },
})

function createJourney(page, bridge) {
  const dialog = page.getByRole('dialog', { name: 'Hero equipment' })
  const worn = dialog.getByRole('region', { name: 'Worn artefacts' })
  const body = worn.getByLabel('Equipment on the hero’s body')
  const slot = (label) =>
    worn.getByRole('button', { name: new RegExp(`^${label}: `) })
  const action = (name) => dialog.getByRole('button', { name, exact: true })
  return { page, bridge, dialog, worn, body, slot, action }
}

const boxesOf = async (locator) =>
  Promise.all((await locator.all()).map((item) => item.boundingBox()))

async function checkSilhouette({ body, slot }) {
  const rows = new Set(
    (await boxesOf(body.getByRole('button'))).map((box) => Math.round(box.y)),
  )
  if (rows.size <= 3) return
  const [head, neck, torso, feet, right, left] = await Promise.all(
    ['Head', 'Neck', 'Torso', 'Feet', 'Right hand', 'Left hand'].map((label) =>
      slot(label).boundingBox(),
    ),
  )
  assert(
    head.y < neck.y && neck.y < torso.y && torso.y < feet.y,
    'Head, neck, torso and feet follow the silhouette',
  )
  assert(right.x < torso.x && torso.x < left.x, 'Hands sit beside the torso')
}

async function checkInventory({ worn, body }, detail) {
  const buttons = worn.getByRole('button')
  assert.equal(await buttons.count(), 19)
  assert.equal(await body.getByRole('button').count(), 9)
  assert(
    (await colourSpread(body.getByAltText('', { exact: true }).first())) > 5,
    'The silhouette is painted',
  )
  const frame = await worn.boundingBox()
  const before = await boxesOf(buttons)
  for (const box of before) {
    assert(
      box.width >= 44 && box.height >= 44,
      'Every equipment target stays accessible ' + detail,
    )
    assertInside(box, frame, 'Every equipment target fits ' + detail)
  }
  for (const button of await buttons.all()) await button.tap({ trial: true })
  assert.deepEqual(
    await boxesOf(buttons),
    before,
    'Equipment fits without vertical scrolling ' + detail,
  )
}

async function checkSize(journey, size, name) {
  const { page, bridge, dialog, slot, action } = journey
  const detail = JSON.stringify({ name, size })
  await page.setViewportSize(size)
  await bridge.settle()
  await checkInventory(journey, detail)
  await checkSilhouette(journey)
  await slot('Spellbook').tap()
  assert.equal(await slot('Spellbook').getAttribute('aria-pressed'), 'true')
  await page.screenshot({
    path: `/tmp/goonk-paperdoll-${name}-${size.width}.png`,
  })
  await slot('Neck').tap()
  await dialog.getByRole('heading', { name: 'Amulet', exact: true }).waitFor()
  assert(await action('Move').isEnabled())
  for (const control of [
    action('Move'),
    action('Close'),
    action('Open commander'),
  ]) {
    const box = await control.boundingBox()
    assert(box.width >= 44 && box.height >= 44, detail)
    assertInside(
      box,
      { x: 0, y: 0, ...size },
      'Actions visible after rotation ' + detail,
    )
  }
}

async function chooseSection({ page, dialog }, name) {
  await dialog.getByRole('combobox', { name: 'Hero sheet section' }).tap()
  await page.getByRole('option', { name }).tap()
  await page.getByRole('listbox').waitFor({ state: 'hidden' })
}

async function moveAmulet(journey) {
  const { bridge, dialog, action, slot } = journey
  const pick = async () => {
    await slot('Neck').tap()
    await action('Move').tap()
    await bridge.lastCommand([62])
    await bridge.replace(hero(true))
    await action('Confirm').waitFor()
  }
  const release = async () => {
    await bridge.replace(hero())
    await action('Confirm').waitFor({ state: 'detached' })
  }
  await pick()
  await action('Cancel').tap()
  await bridge.lastCommand([64])
  await release()
  await pick()
  await chooseSection(journey, /^Backpack/)
  await dialog.getByRole('button', { name: /^Backpack 1: / }).tap()
  await action('Confirm').tap()
  await bridge.lastCommand([62, 19])
  assert.equal(
    await action('Confirm').count(),
    0,
    'A confirmed move cannot be sent twice',
  )
  await release()
}

await forEachBrowser(async ({ name, browser }) => {
  const page = await browser.newPage({
    viewport: sizes[0],
    hasTouch: true,
    storageState: savedLanguage('en'),
  })
  const bridge = await openEngineBridge(page)
  const journey = createJourney(page, bridge)
  await bridge.replace(hero())
  for (const size of sizes) await checkSize(journey, size, name)
  await moveAmulet(journey)
  await chooseSection(journey, 'Classic')
  await page.getByLabel('Touch game scene').waitFor()
  await journey.dialog.waitFor({ state: 'hidden' })
  await page.getByRole('button', { name: 'Mobile view' }).tap()
  await journey.dialog.waitFor()
  await journey.action('Open commander').tap()
  await bridge.lastCommand([85])
  await journey.action('Close').tap()
  await bridge.lastCommand([63])
  assert.deepEqual(bridge.errors, [])
  console.log(
    'PASS',
    name,
    'real slots, equipment/backpack navigation, move/cancel/back and rotation accessibility',
  )
})
