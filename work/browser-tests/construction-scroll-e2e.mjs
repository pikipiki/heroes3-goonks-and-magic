import assert from 'node:assert/strict'
import { openConstruction, projectOf } from './construction-menu-fixture.mjs'
import { inEachBrowser, untilAccepted } from './page-bridge-fixture.mjs'

const sizes = [
  { width: 320, height: 568 },
  { width: 390, height: 844 },
  { width: 716, height: 279 },
  { width: 752, height: 284 },
  { width: 844, height: 390 },
]
const blockedPan = (value) => value === 'none' || /^pan-x(?:\s|$)/.test(value)

function routeReader(bridge, portrait) {
  const read = async () => {
    await bridge.emit('route')
    const [route] = bridge.reported('route').at(-1)
    return { ...route, scroller: portrait ? route.body : route.stepper }
  }
  const steady = async () => {
    let previous = await read()
    return untilAccepted(
      async () => {
        const last = previous
        previous = await read()
        const moved = ['top', 'scroll'].some(
          (key) => previous.scroller[key] !== last.scroller[key],
        )
        return { ...previous, moved }
      },
      ({ moved }) => !moved,
      'The route comes to rest',
    )
  }
  return { read, steady }
}

function checkScroller({ scroller, touch, transition, duration }) {
  assert(
    scroller.client > 0 &&
      scroller.scroll > scroller.client + 20 &&
      /auto|scroll/.test(scroller.overflow),
    `Bounded native scroller ${JSON.stringify(scroller)}`,
  )
  assert(!touch.some(blockedPan), `Touch pan is permitted ${touch}`)
  assert(transition.includes('height'), 'Collapse keeps its height transition')
  assert(duration.split(',').some((value) => Number.parseFloat(value) > 0))
}

async function swipeRoute({ page, reader, touch }) {
  const { scroller } = await reader.steady()
  const { box, client } = scroller
  const x = (box.x + box.right) / 2
  const start = box.y + client * 0.8
  const span = Math.min(220, client * 0.6)
  const dispatch = (type, y) =>
    touch.send('Input.dispatchTouchEvent', {
      type,
      touchPoints:
        y === undefined
          ? []
          : [{ x, y, id: 1, radiusX: 4, radiusY: 4, force: 1 }],
    })
  await dispatch('touchStart', start)
  for (let index = 1; index <= 10; index += 1)
    await dispatch('touchMove', start - (span * index) / 10)
  await dispatch('touchEnd')
  await untilAccepted(
    reader.read,
    (route) => route.scroller.top > 20,
    'A trusted touch swipe advances the route',
  )
  await reader.steady()
  await page.mouse.move(x, start)
  await page.mouse.wheel(0, -10000)
  await untilAccepted(
    reader.read,
    (route) => route.scroller.top === 0,
    'The wheel returns to the start',
  )
}

async function visibleSteps(steps, box) {
  const found = []
  for (const step of await steps.all()) {
    const bounds = await step.boundingBox()
    if (bounds && bounds.y >= box.y && bounds.y + bounds.height <= box.bottom)
      found.push({ step, bounds })
  }
  return found
}

function assertStill(before, after, message) {
  const detail = `${message} ${JSON.stringify({ before, after })}`
  assert(Math.abs(after.body.top - before.body.top) <= 1, detail)
  assert(Math.abs(after.stepper.top - before.stepper.top) <= 1, detail)
  for (const key of ['x', 'y', 'right'])
    assert(
      Math.abs(after.scroller.box[key] - before.scroller.box[key]) <= 1,
      detail,
    )
}

async function checkSelections({ page, bridge, steps, reader, project }) {
  const before = await reader.steady()
  const options = await visibleSteps(steps, before.scroller.box)
  assert(options.length > 0, 'A visible step is available')
  const chosen = [options[0], options.at(-1)]
  for (const { bounds } of chosen) {
    const current = await reader.steady()
    await page.mouse.click(
      bounds.x + bounds.width / 2,
      bounds.y + bounds.height / 2,
    )
    await bridge.settle()
    assertStill(current, await reader.steady(), 'Pointer choice keeps position')
  }
  const { step } = options[0]
  await step.focus()
  const focused = await reader.steady()
  await step.press('Enter')
  await untilAccepted(
    () => step.getAttribute('aria-selected'),
    (value) => value === 'true',
    'The keyboard selects the focused step',
  )
  assertStill(focused, await reader.steady(), 'Keyboard keeps position')
  const hasFocus = async () =>
    /\[active\]/.test(await step.ariaSnapshot({ mode: 'ai' }))
  assert(await hasFocus(), 'The step keeps its focus')
  const [first, ...others] = project.state.buildings
  const cost = first.cost.with(6, first.cost[6] + 1)
  await bridge.emit('model', {
    ...project.state,
    buildings: [{ ...first, cost }, ...others],
  })
  assertStill(focused, await reader.steady(), 'A snapshot keeps position')
  assert(await hasFocus(), 'A snapshot keeps the step focus')
}

async function checkEnds({ page, bridge, steps, reader }) {
  for (const [step, delta] of [
    [steps.last(), 10000],
    [steps.first(), -10000],
  ]) {
    await page.mouse.wheel(0, delta)
    await reader.steady()
    await step.click()
    await untilAccepted(
      () => step.getAttribute('aria-selected'),
      (value) => value === 'true',
      'Both ends of the route stay clickable',
    )
  }
  await bridge.settle()
  assert.deepEqual(bridge.commands(), [], 'Inspection builds nothing')
}

async function checkRoute(scene, { size, language, touch }) {
  const { page, bridge, steps } = scene
  await page.setViewportSize(size)
  const project = projectOf('fortress', language)
  await scene.openProject(project)
  await steps.last().waitFor()
  assert.equal(await steps.count(), 26, 'All real dependency steps retained')
  const reader = routeReader(bridge, size.height > size.width)
  await untilAccepted(
    reader.read,
    ({ scroller }) => scroller.scroll > scroller.client + 20,
    'The opened route overflows its scroller',
  )
  const route = await reader.steady()
  checkScroller(route)
  const { box, client } = route.scroller
  const point = { x: (box.x + box.right) / 2, y: box.y + client / 2 }
  await page.mouse.move(point.x, point.y)
  await page.mouse.wheel(0, -10000)
  await reader.steady()
  if (touch && client > 60) await swipeRoute({ page, reader, touch })
  await page.mouse.move(point.x, point.y)
  await page.mouse.wheel(0, 520)
  await untilAccepted(
    reader.read,
    ({ scroller }) => scroller.top > 20,
    'A real wheel advances the dependency route',
  )
  await checkSelections({ page, bridge, steps, reader, project })
  await page.mouse.move(point.x, point.y)
  await checkEnds({ page, bridge, steps, reader })
}

await inEachBrowser(async ({ name, browser }) => {
  for (const language of ['fr', 'en'])
    for (const size of sizes) {
      const scene = await openConstruction(browser, language)
      const touch =
        name === 'chromium' &&
        (await scene.page.context().newCDPSession(scene.page))
      await checkRoute(scene, { size, language, touch })
      assert.deepEqual(scene.bridge.errors, [])
      await scene.page.close()
    }
  console.log(
    'PASS',
    name,
    '10 construction routes: real wheel, trusted Chromium touch swipes, stable selections and clickable 26-step chain',
  )
})
