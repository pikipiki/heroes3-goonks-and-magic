import assert from 'node:assert/strict'
import {
  assertInside,
  eventually,
  forEachBrowser,
  openEngineBridge,
} from './engine-bridge-fixture.mjs'
import {
  bottom,
  families,
  hallControls,
  hallState,
  mapFamilies,
  right,
  scrollTiers,
  statBoxes,
  steadyBox,
} from './recruitment-hall-fixture.mjs'

const portraits = [
  [430, 873],
  [430, 760],
  [360, 640],
  [360, 650],
  [360, 716],
  [360, 780],
  [393, 851],
  [320, 568],
  [768, 1024],
]
const landscapes = [
  [640, 280],
  [716, 279],
  [716, 335],
  [851, 393],
  [1024, 768],
]
const sizes = [...portraits, ...landscapes].map(([width, height]) => ({
  width,
  height,
}))
const mapState = {
  ...hallState,
  mode: 'map',
  heroName: 'Maille Maille Keeper',
  movement: 1630,
  heroMana: 10,
  heroManaLimit: 10,
  heroHasSpellbook: false,
}
const longName = 'Grandmaster Gremlin of the Ancestral Clockwork Legion'
const near = (first, second, gap = 1) => Math.abs(first - second) <= gap
const boxes = (...parts) => Promise.all(parts.map((part) => part.boundingBox()))
const viewportOf = (size) => ({ x: 0, y: 0, ...size })

async function rowsOf({ list, tiers, form }) {
  const [frame, first, second, card, below] = await boxes(
    list,
    tiers.nth(0),
    tiers.nth(1),
    form(families[0].variants[0]),
    form(families[1].variants[0]),
  )
  return { frame, step: second.y - first.y, card, below }
}

async function checkTwoRows(journey, label) {
  const { frame, step, card, below } = await rowsOf(journey)
  assert(bottom(below) <= bottom(frame) - 7, 'Two tiers fit ' + label)
  assert(near(card.height, below.height), 'Both rows are equal ' + label)
  assert(
    near(step, (frame.height - 16 + 8) / 2, 2),
    'Two rows share the hall ' + JSON.stringify({ label, step, frame }),
  )
  return card
}

async function checkHall(journey, size) {
  const { page, bridge, close, detail, quantity, buy } = journey
  const label = JSON.stringify(size)
  await page.setViewportSize(size)
  await bridge.replace(hallState)
  await steadyBox(bridge, detail)
  await steadyBox(bridge, close)
  const viewport = viewportOf(size)
  const calendar = page.getByRole('button', { name: /^Day 1/ })
  assertInside(await close.boundingBox(), viewport, 'Close is reachable')
  if (size.width < size.height) await checkTwoRows(journey, label)
  else {
    const [rail, amount, action] = await boxes(detail, quantity, buy)
    const stats = await statBoxes(detail)
    for (const stat of stats) assertInside(stat, rail, 'Stats fit ' + label)
    assert(Math.max(...stats.map(bottom)) <= amount.y + 1, 'Stats stay clear')
    assertInside(amount, rail, 'The quantity needs no scrolling ' + label)
    assertInside(action, viewport, 'The purchase is visible ' + label)
    assert.equal(await calendar.filter({ visible: true }).count(), 0)
  }
  await bridge.clear()
  await close.tap()
  await eventually(
    () => bridge.commands(43).length,
    (count) => count === 1,
    'Close leaves the hall once',
  )
}

async function checkMap({ page, bridge }, size) {
  await bridge.replace(mapState)
  const calendar = page.getByRole('button', { name: /^Day 1/ })
  await steadyBox(bridge, calendar)
  const [frame, date, label, days] = await boxes(
    calendar,
    calendar.getByText('1D 1W 1M'),
    calendar.getByText('Recruits'),
    calendar.getByText('7d'),
  )
  assertInside(frame, viewportOf(size), 'The countdown is in the viewport')
  assert(right(days) <= right(frame) - 2, 'The countdown is never cropped')
  if (size.width < size.height) {
    assert(bottom(date) <= label.y + 1, 'The date is above the recruits')
    assert(days.y >= bottom(label) - 1, 'The countdown has its own line')
    return
  }
  assert(near(days.y, label.y, 3), 'The countdown stays on one line')
  const hero = page.getByRole('button', { name: /^Maille Maille Keeper/ })
  const [card, badge, move] = await boxes(
    hero,
    hero.getByText('No spellbook'),
    page.getByRole('button', { name: 'Move', exact: true }),
  )
  assert(card.height >= 48, 'The hero card keeps its height')
  assert(bottom(card) <= move.y - 3, 'The hero card never covers Move')
  assertInside(badge, card, 'The spellbook badge stays in the card')
}

async function checkStableStats({ page, bridge, detail }) {
  const fortFamilies = mapFamilies(() => ({
    attack: 32,
    defense: 30,
    damageMin: 52,
    damageMax: 73,
    health: 460,
  }))
  for (const [width, height] of [landscapes[1], portraits[4], landscapes[2]]) {
    await page.setViewportSize({ width, height })
    await bridge.replace({ ...hallState, fortFamilies })
    await detail.getByText('52–73').waitFor()
    await steadyBox(bridge, detail)
    const before = await statBoxes(detail)
    for (let day = 2; day < 6; day += 1) await bridge.patch({ day })
    assert.deepEqual(await statBoxes(detail), before, 'Stats never shrink')
    const values = before.slice(5).map((box) => box.height)
    assert.equal(new Set(values).size, 1, 'The five values share one size')
  }
}

async function checkLocked({ page, bridge, list, detail, form, ...journey }) {
  const [, open, locked] = families[0].variants
  await page.setViewportSize({ width: 360, height: 716 })
  await bridge.replace(hallState)
  await form(open).tap()
  await steadyBox(bridge, detail)
  const geometry = async () => [
    ...(await boxes(list, detail, form(open))),
    ...(await statBoxes(detail)),
  ]
  const before = await geometry()
  await form(locked).tap()
  await journey.action('Dwelling required').waitFor()
  assert.deepEqual(await geometry(), before, 'A locked form moves nothing')
  assert(await journey.quantity.isDisabled())
  await detail.getByLabel('Unit cost').getByText('300').waitFor()
  assert(await journey.action('Details').isVisible())
  await form(open).tap()
  await journey.action(/^Recruit \d+$/).waitFor()
  assert(await journey.quantity.isEnabled())
  assert.deepEqual(await geometry(), before, 'Coming back moves nothing')
}

async function checkLongName({ page, bridge, forms, detail, title }) {
  const [lead, ...others] = families
  const variants = lead.variants.map((unit) => ({ ...unit, name: longName }))
  const fortFamilies = [{ ...lead, variants }, ...others]
  for (const [width, height] of [portraits[4], landscapes[2]]) {
    await page.setViewportSize({ width, height })
    await bridge.replace({ ...hallState, fortFamilies })
    for (const position of [0, 1]) await forms.nth(position).tap()
    await title.getByText(longName, { exact: true }).waitFor()
    await steadyBox(bridge, title)
    const before = await statBoxes(detail)
    await forms.nth(2).tap()
    const price = detail.getByLabel('Unit cost')
    await price.waitFor()
    assert.deepEqual(await statBoxes(detail), before, 'Stats stay in place')
    const [name, cost] = await boxes(title, price)
    assert(near(name.y, cost.y, 2), 'The cost shares the name row')
    assert(right(name) <= cost.x - 3, 'The name never covers the cost')
    assert(bottom(name) <= before[0].y + 2, 'The whole name is above the stats')
    assert(bottom(cost) <= before[0].y + 1)
  }
}

async function checkBrowserBar(journey) {
  const { page, bridge, list, tiers } = journey
  await page.setViewportSize({ width: 360, height: 716 })
  await bridge.replace(hallState)
  await steadyBox(bridge, tiers.first())
  const anchor = async () => {
    const { frame, step } = await rowsOf(journey)
    return (frame.y - (await tiers.first().boundingBox()).y) / step
  }
  await scrollTiers(journey, 2 * (await rowsOf(journey)).step)
  const before = await anchor()
  assert(before > 1.5, 'The hall is scrolled')
  for (const height of [590, 716]) {
    await page.setViewportSize({ width: 360, height })
    await steadyBox(bridge, tiers.first())
    assert(near(await anchor(), before, 0.05), 'The same tier stays in view')
    const { frame, step } = await rowsOf(journey)
    assert(near(step, (frame.height - 8) / 2, 2), 'Two rows still fit')
  }
  assert(await list.isVisible())
}

async function checkTown({ page, bridge }) {
  await bridge.replace({ ...hallState, mode: 'town' })
  await page.getByRole('button', { name: 'More actions' }).tap()
  const guild = page.getByRole('menuitem', { name: /guild/i }).first()
  const picture = guild.getByRole('presentation', { includeHidden: true })
  await guild.waitFor()
  const box = await eventually(
    () => picture.first().boundingBox(),
    (found) => found?.width > 0,
    'The guild has its picture',
  )
  assertInside(box, await guild.boundingBox(), 'The picture is in its entry')
}

async function checkSafeAreas(browser) {
  const size = { width: 430, height: 932 }
  const page = await browser.newPage({ viewport: size, hasTouch: true })
  const markup =
    '<style>#mobile-app{padding-top:62px;padding-bottom:34px}</style>'
  const bridge = await openEngineBridge(page, { markup })
  const journey = { page, bridge, ...hallControls(page) }
  await bridge.replace(hallState)
  await steadyBox(bridge, journey.detail)
  const card = await checkTwoRows(journey, 'with safe areas')
  assert(card.height >= 180, 'The portraits stay large')
  assert((await journey.close.boundingBox()).y >= 62)
  assert(bottom(await journey.detail.boundingBox()) <= size.height - 34)
  assert.deepEqual(bridge.errors, [])
  await page.close()
}

await forEachBrowser(async ({ name, browser }) => {
  const page = await browser.newPage({ hasTouch: true })
  const bridge = await openEngineBridge(page)
  const journey = { page, bridge, ...hallControls(page) }
  for (const size of sizes) {
    await checkHall(journey, size)
    await checkMap(journey, size)
  }
  await checkStableStats(journey)
  await checkLocked(journey)
  await checkLongName(journey)
  await checkBrowserBar(journey)
  await checkTown(journey)
  assert.deepEqual(bridge.errors, [])
  await checkSafeAreas(browser)
  console.log('PASS', name, sizes.length, 'hall sizes, map date and safe areas')
})
