import assert from 'node:assert/strict'
import {
  lancer,
  variants,
  base,
  sizes,
  screenOf,
  boxesOf,
  geometry,
  checkEvolutions,
  checkPortrait,
  checkLandscape,
  checkPurchase,
  checkSidebar,
  inkOf,
  referenceInk,
} from './recruitment-view-measures.mjs'
import {
  assertSameBox,
  bottom,
  openSimulatedEngine,
  pixels,
  right,
  steady,
  union,
} from './simulated-engine.mjs'

async function checkLongestName(engine, screen, boxes, smallestInk) {
  const selectName = (name) =>
    engine.send({ recruitUnit: { ...variants[3], name } })
  const short = await inkOf(screen.title)
  const replaced = await selectName(variants[3].name)
  assert.deepEqual(replaced, [lancer.name], 'Only the title text is replaced')
  const after = await geometry(engine, screen)
  assertSameBox(after.animation, boxes.animation, 'Longest name, animation')
  assertSameBox(after.amount, boxes.amount, 'Longest name, quantity')
  const long = await inkOf(screen.title)
  assert(
    Math.abs(long.firstLine - short.firstLine) <= 1 &&
      long.firstLine >= smallestInk - 1,
    `The title font never shrinks ${JSON.stringify({ short, long, smallestInk })}`,
  )
  await selectName(variants[3].name.replace('Emperor', 'Empress'))
  await screen.title.getByText('Empress').waitFor()
  const twin = await pixels(screen.title)
  await selectName(variants[3].name)
  const original = await pixels(screen.title)
  let different = 0
  for (let row = 0; row < twin.height; row += 1)
    for (let column = 0; column < twin.width; column += 1)
      if (
        twin.colourAt(column, row).join() !==
        original.colourAt(column, row).join()
      )
        different += 1
  assert(different > 10, 'The last word of the longest name is drawn')
}

async function checkLongDescription(engine, screen, boxes) {
  const recruitUnit = {
    ...base.recruitUnit,
    description: lancer.description.repeat(100),
  }
  assert.deepEqual(await engine.send({ recruitUnit }), [])
  const after = await geometry(engine, screen)
  for (const part of ['animation', 'choices', 'actions', 'amount', 'total'])
    assertSameBox(after[part], boxes[part], `Long description, ${part}`)
  assert(after.description.height > 600, 'The description exceeds its frame')
  await screen.panel
    .page()
    .mouse.move(after.description.x + 20, after.description.y + 8)
  await screen.panel.page().mouse.wheel(0, 400)
  const scrolled = await geometry(engine, screen)
  assert(
    scrolled.description.y < after.description.y - 100,
    'The long description scrolls',
  )
  assertSameBox(scrolled.amount, boxes.amount, 'Scrolling, quantity')
}

async function checkSize(engine, screen, size, smallestInk) {
  const { page } = engine
  await page.setViewportSize(size)
  await engine.send(base)
  await screen.panel.waitFor()
  assert.equal(
    await screen.panel.getByRole('button', { name: /close/iu }).count(),
    0,
  )
  assert.equal(await screen.actions.getByRole('button').count(), 3)
  assert.equal(await screen.choices.getByRole('button').count(), 4)
  const boxes = await geometry(engine, screen)
  await checkEvolutions(screen, size)
  if (size.width < size.height) checkPortrait(boxes)
  else {
    checkLandscape(boxes, size)
    await checkSidebar(engine, screen, size)
  }
  await checkPurchase(screen, boxes, size)
  const visible = (text) =>
    page.getByText(text, { exact: true }).filter({ visible: true })
  await visible('Recruits').waitFor()
  await visible('7d').waitFor()
  assert.equal(await page.getByText(/next week/iu).count(), 0)
  await checkLongestName(engine, screen, boxes, smallestInk)
  await engine.send(base)
  assert.deepEqual(await engine.send(base), [], 'Same snapshot, same nodes')
  await checkLongDescription(engine, screen, boxes)
  await engine.send(base)
  await engine.expectCall(['pointer', 340, 40, 1], () =>
    screen.choices.getByRole('button', { name: /Emperor/u }).tap(),
  )
}

async function checkSolitary(engine, screen) {
  const recruitUnit = {
    ...variants[0],
    name: 'Solitary Dragon',
    damageMin: 35,
    damageMax: 40,
  }
  await engine.send({ ...base, recruitUnit, previewUnits: [recruitUnit] })
  await screen.title.getByText('Solitary Dragon').waitFor()
  assert.equal(await screen.choices.count(), 0, 'No choice for one creature')
  const read = async () => ({
    animation: await screen.animation.boundingBox(),
    labels: await boxesOf(screen.labels),
    values: await boxesOf(screen.values),
    description: await screen.description.boundingBox(),
  })
  const portrait = await steady(engine, read)
  assert(union(portrait.labels).x >= right(portrait.animation))
  assert(portrait.description.y >= bottom(portrait.animation))
  await engine.page.setViewportSize({ width: 716, height: 279 })
  const { animation, labels, values, description } = await steady(engine, read)
  assert(union([...labels, ...values]).width < animation.width)
  assert(description.width > animation.width, 'Wider text than animation')
  await screen.values.getByText('35–40', { exact: true }).waitFor()
  for (const value of values) {
    assert.equal(value.height, values[0].height, '35–40 stays on one line')
    assert(Math.abs(right(value) - right(values[0])) <= 1, 'Values align right')
  }
  await screen.actions
    .getByRole('button', { name: 'Back' })
    .tap({ trial: true })
}

async function checkThreeForms(engine, screen) {
  const previewUnits = variants.slice(0, 3)
  await engine.page.setViewportSize({ width: 360, height: 659 })
  await engine.send({ ...base, recruitUnit: variants[0], previewUnits })
  const cards = screen.choices.getByRole('button')
  const boxes = await steady(engine, () => boxesOf(cards))
  assert.equal(boxes.length, 3)
  assert(
    Math.abs(boxes[2].width - (right(boxes[1]) - boxes[0].x)) < 1,
    'Third portrait evolution fills the row',
  )
  const second = screen.choices.getByRole('button', { name: /Lance Paladin/u })
  await engine.expectCall(['pointer', 140, 40, 1], () => second.tap())
  assert.deepEqual(
    await engine.send({ recruitUnit: variants[1] }),
    ['Picpique'],
    'Selection keeps the animation, the evolutions and the quantity mounted',
  )
  await screen.choices
    .getByRole('button', { name: /Lance Paladin/u, pressed: true })
    .waitFor()
  await screen.panel
    .getByLabel('Animated Picpique, Lance Paladin', { exact: true })
    .waitFor()
  await screen.actions
    .getByRole('button', { name: 'Back' })
    .tap({ trial: true })
}

async function checkUnavailable(engine, screen) {
  const size = { width: 716, height: 279 }
  await engine.page.setViewportSize(size)
  const reasons = ['Out of stock.', 'Recruitment unavailable at this time.']
  for (const [count, reason] of reasons.entries()) {
    const recruitUnit = { ...base.recruitUnit, count }
    await engine.send({
      ...base,
      recruitUnit,
      recruitAmount: 0,
      recruitMaximum: 0,
    })
    await screen.total.getByText(reason).waitFor()
    await checkSidebar(engine, screen, size)
    for (const name of ['Recruit', 'All'])
      await screen.actions
        .getByRole('button', { name, exact: true, disabled: true })
        .waitFor()
  }
}

for (const kind of ['chromium', 'webkit']) {
  const engine = await openSimulatedEngine(kind, {
    viewport: sizes[0],
    watched:
      '[data-preview-creature],.recruit-variants,[data-variant],#recruit-number,.creature-view-head h2',
  })
  try {
    const screen = screenOf(engine.page)
    const smallestInk = await referenceInk(engine.page)
    for (const size of sizes) await checkSize(engine, screen, size, smallestInk)
    await engine.page.setViewportSize(sizes[0])
    await engine.send(base)
    const press = (name) => () =>
      screen.actions.getByRole('button', { name, exact: true }).tap()
    await engine.expectCall(['command', 31, 12, 0, 0, 0, 0], press('All'))
    await engine.expectCall(['command', 33, 0, 0, 0, 0, 0], press('Back'))
    await engine.send({ mode: 'map' })
    await screen.panel.waitFor({ state: 'hidden' })
    await checkSolitary(engine, screen)
    await checkThreeForms(engine, screen)
    await checkUnavailable(engine, screen)
    await engine.finish()
    console.log(
      `PASS ${kind}: ${sizes.length} sizes, 1, 3 and 4 forms, long texts, unavailable purchase, ${engine.total()} ordered calls`,
    )
  } finally {
    await engine.close()
  }
}
