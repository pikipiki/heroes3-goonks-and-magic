import { required } from '../../src/browser/required-value.mts'
import { requireFixture } from './stat-card-fixture.mts'
import {
  chromium,
  expect,
  webkit,
} from '../../tests/quality/node_modules/playwright/test.mjs'
import { PNG } from '../../tests/quality/node_modules/pngjs/lib/png.js'
import {
  screenCases,
  stateFor,
  supplementalScreenSuites,
} from './material-screen-cases.mjs'
import { openShell } from './shell-fixture.mts'
import { silenceTestAudio } from './silent-audio.mts'

import type { Page, Locator, Browser, ViewportSize } from 'playwright'
import type { MatrixState } from './material-screen-cases.mjs'

type Bounds = NonNullable<Awaited<ReturnType<Locator['boundingBox']>>>
type Words = { attack: string; defense: string; stock: string }

const wording: Record<string, Words> = {
  fr: { attack: 'ATQ', defense: 'DÉF', stock: 'Stock' },
  en: { attack: 'ATK', defense: 'DEF', stock: 'Available' },
}
const viewports = [
  { width: 320, height: 568 },
  { width: 360, height: 640 },
  { width: 390, height: 844 },
  { width: 568, height: 280 },
  { width: 716, height: 279 },
  { width: 844, height: 390 },
]
const range = '10000–99999'
const creature = ['12345', '23456', range, '34567', '45678']
const screens: Record<string, [string, string[]]> = {
  army: ['hero-army', creature],
  exchange: ['exchange', creature],
  hall: ['hall', creature],
  sheet: ['creature', creature],
  recruit: ['recruit', creature],
  'recruit-single': ['recruit-single', creature],
  commander: ['commander', creature.slice(0, 4)],
  battle: ['battle', []],
}
const selected = (
  process.env.CASES || [...Object.keys(screens), 'labels'].join(',')
).split(',')
const cases = [
  ...screenCases,
  ...Object.values(supplementalScreenSuites).flat(),
]
const fiveDigits: Record<string, number> = {
  attack: 12345,
  defense: 23456,
  damageMin: 10000,
  damageMax: 99999,
  health: 34567,
  currentHealth: 34567,
  speed: 45678,
}

const enlarge = (source: MatrixState): unknown =>
  JSON.parse(
    JSON.stringify(source),
    (field: string, value: unknown): unknown =>
      typeof value === 'number' ? (fiveDigits[field] ?? value) : value,
  )

const caseState = (screen: string): MatrixState =>
  stateFor(cases.find(([title]) => title === screen))

const density = 3

const brightness = (data: Uint8Array, index: number): number =>
  0.299 * required(data[index], 'red') +
  0.587 * required(data[index + 1], 'green') +
  0.114 * required(data[index + 2], 'blue')

const right = (box: Bounds): number => box.x + box.width

const bottom = (box: Bounds): number => box.y + box.height

const overlaps = (first: Bounds | null, second: Bounds | null): boolean => {
  if (first === null || second === null) {
    throw new Error('Missing cell')
  }

  return (
    first.x < right(second) - 0.1 &&
    second.x < right(first) - 0.1 &&
    first.y < bottom(second) - 0.1 &&
    second.y < bottom(first) - 0.1
  )
}

const sameRow = (first: Bounds, second: Bounds): boolean =>
  Math.abs(first.y - second.y) < 4

async function expectNoInk(
  page: Page,
  strip: Bounds,
  place: string,
): Promise<void> {
  const [left, top] = [Math.floor(strip.x), Math.floor(strip.y)]
  const clip = {
    x: left,
    y: top,
    width: Math.ceil(right(strip)) - left,
    height: Math.ceil(bottom(strip)) - top,
  }
  const image = PNG.sync.read(await page.screenshot({ clip }))
  const edge = Math.ceil((right(strip) - left) * density) - 1
  const end = Math.min((bottom(strip) - top) * density, image.height)
  const start = Math.ceil((strip.x - left) * density) + 1
  let brightest = 0
  for (let row = Math.ceil((strip.y - top) * density); row < end; row += 1)
    for (let column = start; column < edge; column += 1)
      brightest = Math.max(
        brightest,
        brightness(image.data, (row * image.width + column) * 4),
      )

  expect(brightest, `${place}: a value leaves its cell`).toBeLessThan(185)
}

async function expectClearGaps(
  page: Page,
  cells: Locator[],
  place: string,
): Promise<void> {
  for (const [index, cell] of cells.entries()) {
    const name = `${place} value ${index + 1}`
    await cell.click({ trial: true, timeout: 4000 })
    const box = required(await cell.boundingBox(), 'stat cell')

    const boxes = await Promise.all(cells.map((other) => other.boundingBox()))
    const followers = boxes.filter((other) => {
      if (other === null) {
        throw new Error('Missing neighbour')
      }

      return sameRow(box, other) && other.x > box.x
    })
    const end = followers.length
      ? Math.min(
          ...followers.map((other) => required(other, 'following cell').x),
        )
      : right(box) + 3
    const width = end - right(box)
    expect(width, `${name}: distance to the next cell`).toBeGreaterThan(0.5)
    await expectNoInk(page, { ...box, x: right(box), width }, name)
  }
}

async function expectSeparateCells(
  page: Page,
  values: string[],
  place: string,
): Promise<void> {
  const definitions = page.getByRole('definition')
  let start = 0
  await expect
    .poll(
      async () => {
        const texts = await definitions.allTextContents()
        start = Math.max(0, texts.indexOf(range) - 2)

        return texts.slice(start, start + values.length)
      },
      { message: place },
    )
    .toEqual(values)
  const terms = await page.getByRole('term').all()
  const cells = await definitions.all()
  const shown = cells.slice(start, start + values.length)
  await expectClearGaps(page, shown, place)
  const labels = terms.slice(start, start + values.length)
  const boxes = await Promise.all(shown.map((cell) => cell.boundingBox()))
  for (const [index, box] of boxes.entries()) {
    if (labels[index] === undefined || box === null) {
      throw new Error('Missing label or cell')
    }

    if (boxes[0] === undefined || boxes[0] === null) {
      throw new Error('Missing first cell')
    }

    const label = await labels[index].boundingBox()
    expect(overlaps(box, label), `${place} label ${index}`).toBe(false)
    expect(box.height, `${place} lines ${index}`).toBeCloseTo(boxes[0].height)
  }
}

async function openArmy(page: Page): Promise<void> {
  await page.getByRole('dialog').getByRole('combobox').click()
  await page.getByRole('option', { name: /^(Armée|Army)/ }).click()
}

async function expectBattleValues(page: Page, place: string): Promise<void> {
  const values = ['12345', '23456', '10000-99999', '45678'].map((value) =>
    page.getByText(value).last(),
  )
  await expectClearGaps(page, values, place)
}

async function expectStockBesidePrice(
  page: Page,
  words: Words,
  place: string,
): Promise<void> {
  const [label, stock, price] = await Promise.all(
    [
      page.getByText(words.stock, { exact: true }),
      page.getByText('12345', { exact: true }).last(),
      page.getByText(/^(Coût par créature|Cost per creature)$/),
    ].map((part) => part.boundingBox()),
  )
  await page
    .getByText('Total', { exact: true })
    .click({ trial: true, timeout: 4000 })
  const title = required(
    await page.getByRole('heading', { level: 2 }).boundingBox(),
    'stock title',
  )
  if (label === undefined || label === null) {
    throw new Error('Missing stock label')
  }

  if (stock === undefined || price === undefined) {
    throw new Error('Missing stock or price')
  }

  expect(label.x, `${place} stock label`).toBeGreaterThanOrEqual(title.x - 2)
  expect(overlaps(stock, price), `${place} stock and price`).toBe(false)
}

async function expectLabelsApart(
  page: Page,
  words: Words,
  place: string,
): Promise<void> {
  const [attack, defense] = [
    page.getByText(words.attack, { exact: true }).first(),
    page.getByText(words.defense, { exact: true }).first(),
  ]
  await expect(attack, place).toBeVisible()
  expect(
    overlaps(await attack.boundingBox(), await defense.boundingBox()),
    place,
  ).toBe(false)
}

async function exerciseCards(
  browser: Browser,
  language: string,
  context: string,
): Promise<number> {
  const page = await browser.newPage({
    hasTouch: true,
    deviceScaleFactor: density,
  })
  await silenceTestAudio(page)
  const show = await openShell(page, cases, language)
  const words = required(wording[language], 'card language')

  const measure = async (
    name: string,
    viewport: ViewportSize,
  ): Promise<void> => {
    const place = `${context} ${name} ${viewport.width}x${viewport.height}`
    const [screen, values] = screens[name] ?? ['exchange']
    await page.setViewportSize(viewport)
    if (name === 'labels') {
      await show(caseState(screen))

      return expectLabelsApart(page, words, place)
    }

    if (values === undefined) {
      throw new Error('Missing stat values')
    }

    const state = requireFixture(enlarge(caseState(screen)), 'stat card')
    if (screen.startsWith('recruit'))
      required(state.recruitUnit, 'recruit unit').count = 12345

    await show(state)
    if (name === 'army') await openArmy(page)

    if (name === 'battle') return expectBattleValues(page, place)

    await expectSeparateCells(page, values, place)
    if (screen.startsWith('recruit'))
      await expectStockBesidePrice(page, words, place)
  }

  let failures = 0
  for (const name of selected) {
    const problems = []
    for (const viewport of viewports)
      try {
        await measure(name, viewport)
      } catch (error) {
        if (!(error instanceof Error)) {
          throw new Error('Missing error details')
        }

        problems.push(
          `${viewport.width}: ${error.message.replaceAll('\n', ' ').slice(0, 260)}`,
        )
      }

    failures += problems.length ? 1 : 0
    const verdict = problems.length ? 'FAIL' : 'PASS'
    console.log([`${verdict} ${context}: ${name}`, ...problems].join('\n  '))
  }

  await page.close()

  return failures
}

let failed = 0
for (const [engineName, engine] of Object.entries({ chromium, webkit })) {
  if (!(process.env.ENGINES || 'chromium,webkit').includes(engineName)) continue

  const browser = await engine.launch({ headless: true })
  try {
    for (const language of ['fr', 'en'])
      failed += await exerciseCards(
        browser,
        language,
        `${engineName} ${language}`,
      )
  } finally {
    await browser.close()
  }
}

if (failed) throw new Error(`${failed} stat card checks failed`)
