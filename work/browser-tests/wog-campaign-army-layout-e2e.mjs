import assert from 'node:assert/strict'
import {
  assertInside,
  eventually,
  forEachBrowser,
  openEngineBridge,
  savedLanguage,
  visibleBox,
} from './engine-bridge-fixture.mjs'
import { restingBox, swipe } from './touch-gestures.mjs'

const sizes = [
  [320, 568],
  [390, 844],
  [568, 320],
  [844, 390],
  [768, 1024],
  [1024, 768],
  [1180, 820],
].map(([width, height]) => ({ width, height }))
const longName = 'A creature with a long descriptive name'
const dragons = (count) => ({
  id: 135,
  key: 'core:rustDragon',
  name: 'Rust Dragon',
  count,
})
const goblins = (count, id = 84) => ({
  id,
  key: 'core:goblin',
  name: longName,
  count,
})
const empty = [null, null, null, null]
const offered = (count) => [
  dragons(count),
  ...Array.from({ length: 6 }, () => goblins(10)),
]
const received = [goblins(25), goblins(15), goblins(8, 86)]

const exchangeState = (garrison, upper, lower) => ({
  mode: 'hero-exchange',
  turn: true,
  campaignPending: true,
  heroExchange: {
    troopsOnly: true,
    classicOnly: false,
    garrison,
    heroes: [
      { id: 700, name: 'Event', needsLastStack: false, slots: upper },
      { id: 633, name: 'Lydorie', needsLastStack: true, slots: lower },
    ].map(({ needsLastStack, slots, ...hero }) => ({
      ...hero,
      owned: true,
      slots: [],
      portrait: { x: 0, y: 0, w: 48, h: 56 },
      army: { needsLastStack, slots },
    })),
  },
})

const exchangeWindow = (page, garrison) => {
  const roster = (name) => page.getByRole('region', { name, exact: true })
  const upper = garrison ? 'Event' : 'Available creatures'
  return {
    title: page.getByRole('heading', {
      name: garrison ? 'Leave guards' : 'Arrange army',
    }),
    finish: page.getByRole('button', { name: 'Close' }),
    dragon: page.getByRole('button', { name: `${upper}, Rust Dragon, 3` }),
    slots: (side) =>
      roster([upper, 'Lydorie'][side]).getByRole('button', {
        name: new RegExp(`^${[upper, 'Lydorie'][side]}, `),
      }),
    actions: page.getByRole('button', { name: 'Actions', exact: true }),
    quantity: page.getByRole('spinbutton', { name: 'Quantity' }),
    confirm: page.getByRole('button', { name: /^Confirm/ }),
  }
}

async function checkLayout(page, view, size) {
  const screen = { x: 0, y: 0, ...size }
  const finish = await visibleBox(view.finish, 'Finish is visible')
  assert(finish.width >= 44 && finish.height >= 44, 'Finish is finger sized')
  assertInside(finish, screen, 'Finish stays reachable')
  assert(await view.title.isVisible())
  assert.equal(await page.getByRole('tab').count(), 0)
  const boxes = []
  for (const side of [0, 1]) {
    assert.equal(await view.slots(side).count(), 7)
    for (const slot of await view.slots(side).all())
      boxes.push(await visibleBox(slot, 'The troop is laid out'))
  }
  for (const box of boxes)
    assert(box.width >= 44 && box.height >= 44, 'Troops stay finger sized')
  if (size.width <= size.height) return
  const edge = Math.max(...boxes.map((box) => box.right))
  const title = await visibleBox(view.title, 'The title is visible')
  assert(title.x >= edge - 1 && finish.x >= edge - 1, 'Commands on the right')
}

async function checkTouchScroll(page, bridge, view, size) {
  const last = view.slots(0).last()
  const before = await restingBox(last, bridge)
  if (before.y + before.height <= size.height) return
  const first = await view.slots(0).first().boundingBox()
  const x = first.x + first.width / 2
  await swipe(
    page,
    bridge,
    { x, y: size.height * 0.6 },
    { x, y: size.height * 0.25 },
  )
  const after = await restingBox(last, bridge)
  assert(
    after.y < before.y - 10,
    `A finger scrolls the troops at ${size.width}x${size.height}`,
  )
}

async function checkDetails(page, bridge, view, state) {
  await view.dragon.tap()
  await view.actions.tap()
  const details = page.getByRole('menuitem', { name: 'Details' })
  const box = await visibleBox(details, 'The creature sheet is offered')
  assert(box.width >= 48 && box.height >= 44, 'Details is finger sized')
  await bridge.clear()
  await details.tap()
  await bridge.lastCommand([41, 700, 0])
  assert.equal(bridge.commands(41).length, 1)
  await bridge.replace({ ...state, mode: 'creature', creatureUnit: dragons(3) })
  await page.getByRole('heading', { name: 'Rust Dragon' }).waitFor()
  await bridge.replace(state)
  await view.title.waitFor()
}

async function checkSplitTransfer(page, bridge, view, state) {
  await view.dragon.tap()
  await view.actions.tap()
  await page.getByRole('menuitem', { name: 'Split' }).tap()
  await view.quantity.fill('1')
  await view.quantity.focus()
  for (let day = 1; day <= 5; day += 1) await bridge.replace({ ...state, day })
  assert.equal(await view.quantity.inputValue(), '1')
  await page.keyboard.press('ArrowUp')
  assert.equal(await view.quantity.inputValue(), '2', 'Focus stays in place')
  await page.keyboard.press('ArrowDown')
  await view.slots(1).nth(3).tap()
  await bridge.clear()
  await view.confirm.tap()
  await bridge.lastCommand([94, 0, 0, 3, 1, 135])
  assert.equal(bridge.commands(94).length, 1, 'One transfer')
}

async function checkMerge(bridge, view) {
  await view.slots(1).nth(1).tap()
  await view.slots(1).nth(0).tap()
  await bridge.clear()
  await view.confirm.tap()
  await bridge.lastCommand([94, 3, 1, 0, 15, 84])
  assert.equal(bridge.commands(94).length, 1, 'One merge')
}

async function checkFinish(page, bridge, view, state) {
  await bridge.replace({ mode: 'map', campaignPending: true })
  assert(await view.title.isVisible(), 'The window stays during the wait')
  assert(await view.finish.isDisabled())
  await bridge.replace(state)
  await eventually(() => view.finish.isEnabled(), Boolean, 'Finish returns')
  const box = await view.finish.boundingBox()
  const centre = [box.x + box.width / 2, box.y + box.height / 2]
  await bridge.clear()
  await view.finish.tap()
  await page.touchscreen.tap(...centre)
  await bridge.lastCommand([1])
  const sent = bridge.commands().filter(([code]) => [1, 93].includes(code))
  assert.deepEqual(
    sent.map(([code]) => code),
    [1],
    'One OK, never a silent close',
  )
  await bridge.replace({ mode: 'map', campaignPending: false })
  await view.title.waitFor({ state: 'hidden' })
}

async function playExchange(page, bridge, size, { garrison, touchScroll }) {
  const view = exchangeWindow(page, garrison)
  const state = exchangeState(garrison, offered(3), [...received, ...empty])
  await page.setViewportSize(size)
  await bridge.replace(state)
  await checkLayout(page, view, size)
  if (touchScroll) await checkTouchScroll(page, bridge, view, size)
  await checkDetails(page, bridge, view, state)
  await checkSplitTransfer(page, bridge, view, state)
  const split = [...received, dragons(1), null, null, null]
  await bridge.replace(exchangeState(garrison, offered(2), split))
  await checkMerge(bridge, view)
  const merged = [goblins(40), null, ...split.slice(2)]
  const last = exchangeState(garrison, offered(2), merged)
  await bridge.replace(last)
  await checkFinish(page, bridge, view, last)
}

await forEachBrowser(async ({ name, browser }) => {
  const page = await browser.newPage({
    hasTouch: true,
    storageState: savedLanguage('en'),
  })
  const bridge = await openEngineBridge(page)
  for (const garrison of [false, true])
    for (const size of sizes)
      await playExchange(page, bridge, size, {
        garrison,
        touchScroll: name === 'chromium',
      })
  assert.deepEqual(bridge.errors, [])
  console.log('PASS', name, 'fourteen army layouts, one transfer and one OK')
})
