import assert from 'node:assert/strict'
import { bottom, pixels, right, steady, union } from './simulated-engine.mjs'

export const lancer = {
  id: 1,
  key: 'goonk:picpique',
  name: 'Picpique, Crystal Lancer',
  count: 12,
  attack: 14,
  defense: 13,
  damageMin: 7,
  damageMax: 12,
  health: 45,
  speed: 8,
  cost: [0, 0, 0, 0, 0, 1, 3000, 0],
  description:
    'A crystal spear also strikes the unit behind the target. Enemies cannot retaliate.',
  nativeFlags: { flying: false },
}
export const variants = [
  'Picpique',
  'Picpique, Lance Paladin',
  'Picpique, Crystal Lancer',
  'Picpique, Ancestral Crystal Spear Emperor',
].map((name, index) => ({
  ...lancer,
  id: index + 1,
  name,
  upgradeRank: index + 1,
  preview: { x: 100 * index, y: 0, w: 80, h: 80 },
}))
export const base = {
  mode: 'recruit',
  turn: true,
  day: 8,
  resources: [9999, 9999, 9999, 9999, 9999, 9999, 9999999, 9999],
  recruitUnit: variants[2],
  recruitAmount: 1,
  recruitMaximum: 12,
  previewUnits: variants,
  armies: [],
}
export const sizes = [
  { width: 360, height: 659 },
  { width: 320, height: 568 },
  { width: 430, height: 873 },
  { width: 716, height: 279 },
  { width: 844, height: 390 },
  { width: 1024, height: 768 },
]

export function screenOf(page) {
  const panel = page.getByRole('dialog', { name: 'Creature overview' })
  const paragraph = panel.getByRole('paragraph')
  return {
    panel,
    animation: panel.getByLabel(/^Animated /u),
    choices: panel.getByRole('group', { name: 'Creatures and evolutions' }),
    title: panel.getByRole('heading', { level: 2 }),
    description: paragraph.first(),
    total: paragraph.filter({ hasText: 'Total' }),
    amount: panel.getByRole('spinbutton', { name: 'Quantity to recruit' }),
    slider: panel.getByRole('slider', { name: 'Adjust recruitment' }),
    actions: panel.getByRole('navigation', { name: 'Game actions' }),
    labels: panel.getByRole('term'),
    values: panel.getByRole('definition'),
  }
}
export const boxesOf = async (locator) =>
  Promise.all((await locator.all()).map((item) => item.boundingBox()))

export async function geometry(engine, screen) {
  return steady(engine, async () => ({
    animation: await screen.animation.boundingBox(),
    choices: await screen.choices.boundingBox(),
    description: await screen.description.boundingBox(),
    facts: union([
      ...(await boxesOf(screen.labels)),
      ...(await boxesOf(screen.values)),
    ]),
    title: await screen.title.boundingBox(),
    amount: await screen.amount.boundingBox(),
    slider: await screen.slider.boundingBox(),
    total: await screen.total.boundingBox(),
    actions: await screen.actions.boundingBox(),
  }))
}

export async function checkEvolutions(screen, size) {
  for (const { name } of variants) {
    const card = screen.choices
      .getByRole('button')
      .filter({ has: screen.panel.page().getByText(name, { exact: true }) })
    const box = await card.boundingBox()
    const text = await card.getByText(name, { exact: true }).boundingBox()
    const details = JSON.stringify({ size, name, box, text })
    assert(box.width >= 44 && box.height >= 44, `Touchable card ${details}`)
    assert(box.x >= 0 && right(box) <= size.width + 1, `On screen ${details}`)
    assert(
      text.y >= box.y - 1 && bottom(text) <= bottom(box) + 1,
      `Whole evolution name ${details}`,
    )
  }
}

export function checkPortrait({ animation, choices, facts }) {
  assert(
    Math.abs(animation.height - choices.height) < 1,
    'Animation spans the evolution grid height',
  )
  assert(choices.x >= right(animation), 'Evolutions beside the animation')
  assert(facts.y >= bottom(animation) - 1, 'Statistics below the animation')
}
export function checkLandscape(
  { animation, choices, description, facts },
  size,
) {
  const expected = Math.min(size.width * 0.3, 350)
  assert(
    Math.abs(animation.width - expected) <= 2,
    `The animation takes 30% of the screen: ${animation.width}`,
  )
  assert(right(choices) <= animation.x, 'Evolutions left of the animation')
  assert(description.x >= right(animation), 'Description after the animation')
  assert(facts.x >= right(animation), 'Statistics share the text column')
  assert(description.y >= bottom(facts), 'Description below the statistics')
}

export async function checkPurchase(screen, boxes, size) {
  for (const name of ['Gems', 'Gold'])
    assert.equal(await screen.total.getByRole('img', { name }).count(), 1, name)
  assert(
    bottom(boxes.total) <= boxes.actions.y,
    `Whole total above the actions ${JSON.stringify({ size, boxes })}`,
  )
  assert(
    bottom(union([boxes.amount, boxes.slider])) <= boxes.actions.y + 1,
    `Quantity above the actions ${JSON.stringify({ size, boxes })}`,
  )
  for (const name of ['Recruit', 'All', 'Back']) {
    const action = screen.actions.getByRole('button', { name, exact: true })
    const box = await action.boundingBox()
    assert(
      box.width >= 44 && box.height >= 44 && box.y >= 0,
      `${name} is touchable ${JSON.stringify({ size, box })}`,
    )
    assert(bottom(box) <= size.height + 1, `${name} stays on screen`)
    await action.tap({ trial: true })
  }
}

export async function checkSidebar(engine, screen, size) {
  const { title, total, actions, amount } = await geometry(engine, screen)
  const resources = await screen.panel
    .getByRole('list', { name: 'Available resources' })
    .boundingBox()
  assert(
    title.y >= bottom(resources) - 1 &&
      amount.y >= bottom(title) &&
      bottom(union([total, amount])) <= actions.y,
    `Side column fits without scrolling ${JSON.stringify({ size, title, amount, total, actions, resources })}`,
  )
}

export async function inkOf(title) {
  const { width, height, colourAt } = await pixels(title)
  const rows = []
  for (let row = 0; row < height; row += 1) {
    let lit = false
    for (let column = 0; column < width && !lit; column += 1) {
      const [red, green, blue] = colourAt(column, row)
      lit = red > 170 && green > 140 && blue > 80
    }
    if (lit) rows.push(row)
  }
  const end = rows.findIndex((row, index) => rows[index + 1] !== row + 1)
  return { firstLine: end + 1, drawing: rows.join() }
}
export async function referenceInk(page) {
  const sample = await page.context().newPage()
  await sample.setContent(
    '<style>body{background:#000}h2{color:#ffe3a0;font:400 16px Georgia,serif;margin:0;padding:4px}</style><h2>Picpique, Crystal Lancer</h2>',
  )
  const { firstLine } = await inkOf(sample.getByRole('heading'))
  await sample.close()
  return firstLine
}
