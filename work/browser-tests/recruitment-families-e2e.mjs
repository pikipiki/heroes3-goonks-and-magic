import assert from 'node:assert/strict'
import {
  assertInside,
  eventually,
  forEachBrowser,
  openEngineBridge,
} from './engine-bridge-fixture.mjs'
import {
  bottom,
  expectColour,
  families,
  hallControls,
  hallState,
  right,
  sceneMarkup,
  scrollTiers,
  statBoxes,
  steadyBox,
  units,
} from './recruitment-hall-fixture.mjs'

const tall = { width: 430, height: 873 }
const wide = { width: 932, height: 430 }
const sizes = [
  tall,
  wide,
  { width: 568, height: 320 },
  { width: 320, height: 740 },
  { width: 360, height: 640 },
  tall,
]
const live = {
  ...hallState,
  previewUnits: units.map((unit) => ({
    ...unit,
    preview: { x: 0, y: 0, w: 100, h: 100 },
  })),
}
const red = [200, 0, 0]
const green = [0, 200, 0]
const blue = [0, 0, 200]
const paint = (colour) => ({ sceneFill: `rgb(${colour})` })

async function checkPreviews({ page, bridge, form }) {
  const [first, second] = units
  await bridge.replace({ ...live, ...paint(red) })
  await expectColour(form(second), red, 'The selected tile is live')
  await expectColour(form(first), green, 'Other tiles keep their portrait')
  await form(first).focus()
  await bridge.patch(paint(blue))
  await expectColour(form(first), blue, 'Keyboard focus selects the live tile')
  await expectColour(form(second), green, 'The former tile is still again')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await bridge.patch(paint(red))
  await expectColour(form(first), green, 'Reduced motion keeps a portrait')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await bridge.patch(paint(red))
  await expectColour(form(first), red, 'Motion comes back')
}

async function checkRow(forms, size) {
  const boxes = await Promise.all(forms.map((form) => form.boundingBox()))
  for (const box of boxes) {
    assert(Math.abs(box.y - boxes[0].y) < 1, 'The forms share a row')
    assert(box.width >= 44 && box.x >= 0 && right(box) <= size.width + 0.5)
  }
  return boxes[0]
}

async function checkLayout(journey, size) {
  const { page, bridge, sheet, list, tiers, forms, detail, buy } = journey
  const label = JSON.stringify(size)
  const viewport = { x: 0, y: 0, ...size }
  await page.setViewportSize(size)
  await steadyBox(bridge, detail)
  assert.equal(await tiers.count(), families.length)
  assert.equal(await forms.count(), units.length)
  const lead = families[0].variants.map((unit) => journey.form(unit))
  const card = await checkRow(lead, size)
  const [frame, rail, action] = await Promise.all(
    [list, detail, buy].map((part) => part.boundingBox()),
  )
  if (size.width < size.height) {
    const next = await journey.form(families[1].variants[0]).boundingBox()
    if (size.height > 640)
      assert(bottom(next) <= bottom(frame) + 1, 'Two tiers fit ' + label)
    assert(card.height >= 100, 'The portrait stays usable ' + label)
  } else {
    const surface = await sheet.boundingBox()
    assert(card.height > frame.height * 0.8, 'A tier fills the hall ' + label)
    assert(rail.x > surface.x + surface.width * 0.35, 'Details on the right')
  }
  const stats = Math.max(...(await statBoxes(detail)).map(bottom))
  const amount = await journey.quantity.boundingBox()
  assert(amount.y >= stats - 1, 'Details and quantity never overlap ' + label)
  assertInside(action, viewport, 'The recruit action is visible ' + label)
  const [, base, locked] = families[0].variants
  await journey.form(locked).tap()
  assert(await journey.action('Dwelling required').isDisabled())
  await journey.form(base).tap()
  assert(await journey.action(/^Recruit \d+$/).isEnabled())
}

async function checkKingdomBar({ page, bridge, sheet }) {
  for (const size of [
    { width: 390, height: 844 },
    { width: 320, height: 650 },
    wide,
  ]) {
    const landscape = size.width > size.height
    const label = JSON.stringify(size)
    await page.setViewportSize(size)
    const resources = landscape
      ? sheet.getByRole('list', { name: 'Available resources' })
      : page.getByRole('list', { name: 'Kingdom resources' })
    const menu = landscape
      ? sheet.getByRole('button', { name: 'Menu', exact: true })
      : page.getByRole('button', { name: 'Game menu' })
    await steadyBox(bridge, menu)
    await steadyBox(bridge, resources)
    const cells = await resources.getByRole('listitem').all()
    assert.equal(cells.length, 8, 'The bar includes the modded resource')
    const corner = await menu.boundingBox()
    const row = { ...corner, x: right(corner), width: size.width }
    row.width -= row.x
    for (const cell of cells)
      assertInside(await cell.boundingBox(), row, 'A resource fits ' + label)
    assert.equal(await page.getByText('Town creatures').count(), 0)
    if (landscape) continue
    const calendar = page.getByRole('button', { name: /Recruits in 7 days/ })
    const date = await calendar.boundingBox()
    assertInside(date, row, 'The calendar fits ' + label)
    const last = await cells.at(-1).boundingBox()
    assert(right(last) <= date.x + 1, 'The calendar covers no resource')
  }
}

async function checkUnlock({ bridge, page, ...journey }) {
  const { detail, list, form, action } = journey
  const [, open, locked] = families[4].variants
  const buildings = [
    {
      id: 52,
      key: 'core:dwellingLvl5',
      name: 'Final sanctuary',
      allowed: false,
      state: 8,
      missingPrerequisites: [0],
    },
    {
      id: 0,
      key: 'core:mageGuild1',
      name: 'Mage Guild Level 1',
      allowed: true,
      state: 7,
    },
  ]
  const fortFamilies = families.map((family) => ({
    ...family,
    variants: family.variants.map((unit) =>
      unit.id === locked.id ? { ...unit, requiredBuildingId: 52 } : unit,
    ),
  }))
  await bridge.replace({
    ...hallState,
    townFaction: 'core:tower',
    fortFamilies,
    buildings,
  })
  await form(open).tap()
  for (const size of [
    { width: 390, height: 844 },
    { width: 568, height: 320 },
  ]) {
    await page.setViewportSize(size)
    await steadyBox(bridge, form(open))
    await form(locked).scrollIntoViewIfNeeded()
    await steadyBox(bridge, form(open))
    const geometry = () =>
      Promise.all(
        [list, form(open), detail, action('Details'), journey.quantity].map(
          (part) => part.boundingBox(),
        ),
      )
    const before = await geometry()
    const buy = await action(/^Recruit \d+$/).boundingBox()
    await form(locked).tap()
    const unlock = action('How to unlock')
    await unlock.waitFor()
    assert(await journey.quantity.isDisabled())
    assert.deepEqual(await unlock.boundingBox(), buy)
    assert.deepEqual(await geometry(), before, 'A locked form moves nothing')
    await form(open).tap()
    await action(/^Recruit \d+$/).waitFor()
    assert.deepEqual(await geometry(), before, 'Coming back moves nothing')
  }
}

async function checkMods({ page, bridge, list, forms }) {
  const [lead, ...others] = families
  const extra = lead.variants.map((unit, index) => ({
    ...unit,
    id: 100 + index,
    name: 'Modded ' + index,
    rank: 3 + index,
  }))
  const modded = { ...lead, variants: [...lead.variants, ...extra] }
  const size = { width: 320, height: 740 }
  await page.setViewportSize(size)
  await bridge.replace({ ...hallState, fortFamilies: [modded, ...others] })
  await list.getByRole('button', { name: /Modded 2/ }).waitFor()
  await steadyBox(bridge, forms.first())
  await checkRow((await forms.all()).slice(0, 6), size)
  await bridge.replace(hallState)
  await list
    .getByRole('button', { name: /Modded/ })
    .first()
    .waitFor({ state: 'detached' })
  assert.equal(await forms.count(), units.length)
}

async function recruitOnce({ page, bridge, form, detail, action }) {
  await page.setViewportSize(tall)
  await form(units[1]).tap()
  await bridge.clear()
  const box = await action(/^Recruit \d+$/).boundingBox()
  await action(/^Recruit \d+$/).tap()
  await detail.getByRole('button', { name: 'Recruiting…' }).waitFor()
  await page.touchscreen.tap(box.x + 20, box.y + 20)
  await bridge.settle()
  assert.equal(bridge.commands(61).length, 1, 'One recruitment while pending')
  const [lead, ...others] = families
  const variants = lead.variants.map((unit) => ({ ...unit, count: 11 }))
  await bridge.patch({
    fortFamilies: [{ ...lead, count: 11, variants }, ...others],
  })
  assert(await action(/^Recruit \d+$/).isEnabled())
}

async function keepScroll(journey, { from, rotate }) {
  const { page, bridge, tiers, form, close, list } = journey
  const unit = families[4].variants[1]
  await page.setViewportSize(from)
  await bridge.replace(hallState)
  await form(unit).tap()
  await steadyBox(bridge, tiers.first())
  const offset = async () => {
    const [first, second] = await Promise.all(
      [tiers.nth(0), tiers.nth(1)].map((tier) => tier.boundingBox()),
    )
    const frame = await list.boundingBox()
    return (frame.y - first.y) / (second.y - first.y)
  }
  const before = await offset()
  assert(before > 1, 'The hall is scrolled')
  await eventually(
    () => bridge.commands(60).some((command) => command[2] === unit.id),
    Boolean,
    'The preview is requested before the details',
  )
  await journey.action('Details').tap()
  await bridge.lastCommand([42, unit.id])
  await bridge.patch({ mode: 'creature', creatureUnit: unit })
  await list.waitFor({ state: 'detached' })
  if (rotate) await page.setViewportSize(rotate)
  await steadyBox(bridge, journey.sheet)
  await close.tap()
  await bridge.lastCommand([43])
  await bridge.patch({ mode: 'fort' })
  await list.waitFor()
  await steadyBox(bridge, tiers.first())
  const after = await offset()
  assert(
    Math.abs(after - before) < 0.05,
    'The hall returns to its tier: ' + JSON.stringify({ before, after }),
  )
  assert.equal(await form(unit).getAttribute('aria-pressed'), 'true')
}

async function restartAtTop(journey) {
  const { bridge, list, tiers } = journey
  await scrollTiers(journey, 600)
  await bridge.patch({ mode: 'town' })
  await list.waitFor({ state: 'detached' })
  await bridge.patch({ mode: 'fort' })
  await list.waitFor()
  const [tier, frame] = await Promise.all([
    steadyBox(bridge, tiers.first()),
    list.boundingBox(),
  ])
  assert(tier.y >= frame.y, 'A fresh hall starts at the top')
}

await forEachBrowser(async ({ name, browser }) => {
  const page = await browser.newPage({ viewport: tall, hasTouch: true })
  const bridge = await openEngineBridge(page, { markup: sceneMarkup })
  const journey = { page, bridge, ...hallControls(page) }
  await checkPreviews(journey)
  await bridge.replace(hallState)
  for (const size of sizes) await checkLayout(journey, size)
  await checkKingdomBar(journey)
  await checkUnlock(journey)
  await checkMods(journey)
  await recruitOnce(journey)
  await keepScroll(journey, { from: tall })
  await keepScroll(journey, { from: wide })
  await keepScroll(journey, { from: tall, rotate: wide })
  await restartAtTop(journey)
  assert.deepEqual(bridge.errors, [])
  console.log('PASS', name, units.length, 'forms, unlock, purchase and scroll')
})
