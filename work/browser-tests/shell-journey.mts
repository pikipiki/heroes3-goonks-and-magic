import assert from 'node:assert/strict'
import { expect } from '../../tests/quality/node_modules/playwright/test.mjs'
import {
  eventually,
  forEachBrowser,
  openEngineBridge,
  savedLanguage,
  visibleBox,
} from './engine-bridge-fixture.mjs'
import type { Locator, Page } from 'playwright-core'
import type { EngineBridge } from './engine-bridge-fixture.mjs'

interface Size {
  readonly width: number
  readonly height: number
}

interface Box {
  readonly x: number
  readonly y: number
  readonly width: number
  readonly height: number
  readonly right: number
  readonly bottom: number
}

interface Scene {
  readonly page: Page
  readonly bridge: EngineBridge
  readonly language: string
  readonly place: string
  readonly french: boolean
}

interface RestScene {
  readonly page: Page
  readonly bridge: EngineBridge
}

interface EngineOptions {
  readonly styles?: readonly string[]
  readonly modules?: readonly string[]
  readonly markup?: string
  readonly eventName?: string
  readonly overrides?: Readonly<Record<string, string>>
  readonly publishedOrigin?: string
}

interface LanguageOptions extends EngineOptions {
  readonly settings?: Readonly<Record<string, string>>
}

interface Point {
  readonly left: number
  readonly top: number
}

export const isPortrait = ({ width, height }: Size): boolean => height > width

export async function eachLanguage(
  run: (scene: Scene) => Promise<void> | void,
  { settings = {}, ...options }: LanguageOptions = {},
): Promise<void> {
  await forEachBrowser(async ({ name, browser }) => {
    for (const language of ['fr', 'en']) {
      const storageState = savedLanguage(language)
      const saved = Object.entries(settings)
      if (storageState.origins[0] === undefined) {
        throw new Error('Missing storage origin')
      }

      storageState.origins[0].localStorage.push(
        ...saved.map(([key, value]) => ({ name: key, value })),
      )
      const page = await browser.newPage({ hasTouch: true, storageState })
      page.setDefaultTimeout(10_000)
      const bridge = await openEngineBridge(page, options)
      const place = `${name} ${language}`
      await run({ page, bridge, language, place, french: language === 'fr' })
      assert.deepEqual(bridge.errors, [], place)
      await page.close()
    }
  })
}

const problemOf = async (
  check: () => Promise<void> | void,
): Promise<string | undefined> => {
  try {
    await check()

    return ''
  } catch (error) {
    if (!(error instanceof Error)) {
      throw new Error('Invalid error')
    }

    return error.stack
  }
}

export const settled = (
  check: () => Promise<void> | void,
  place: string,
): Promise<string | undefined> =>
  eventually(
    () => problemOf(check),
    (problem) => !problem,
    place,
    8000,
  )

export async function atRest({ page, bridge }: RestScene): Promise<void> {
  const layout = (): Promise<string> =>
    page
      .getByRole('region', { name: /^Heroes Goonk/ })
      .ariaSnapshot({ mode: 'ai', boxes: true })

  let previous = ''

  const unchanged = async (): Promise<boolean> => {
    await bridge.settle()
    await bridge.settle()
    const before = previous
    previous = await layout()

    return previous === before
  }

  await expect.poll(unchanged, { timeout: 8000 }).toBe(true)
}

export async function resize(scene: Scene, viewport: Size): Promise<void> {
  await scene.page.setViewportSize(viewport)
  await atRest(scene)
}

export async function show(scene: Scene, state: object): Promise<void> {
  await scene.bridge.replace(state)
  await atRest(scene)
}

export const boxOf = (locator: Locator): Promise<Box> =>
  visibleBox(locator, 'The element is shown')

export const boxesOf = async (locators: readonly Locator[]): Promise<Box[]> =>
  Promise.all(locators.map((locator) => boxOf(locator)))

export const centre = (box: Box): Point => ({
  left: box.x + box.width / 2,
  top: box.y + box.height / 2,
})

export function expectOnScreen(
  box: Box,
  { width, height }: Size,
  place: string,
): void {
  const inside =
    box.x >= -1 &&
    box.y >= -1 &&
    box.right <= width + 1 &&
    box.bottom <= height + 1
  expect(inside, `${place} ${JSON.stringify(box)}`).toBe(true)
}

export function expectAcross(
  box: Box,
  { width }: { readonly width: number },
  place: string,
): void {
  expect(box.x, place).toBeGreaterThanOrEqual(0)
  expect(box.right, place).toBeLessThanOrEqual(width + 0.5)
}

export function expectSameLine(first: Box, second: Box, place: string): void {
  expect(Math.abs(first.y - second.y), place).toBeLessThan(1)
}

export async function sendsOnce(
  bridge: EngineBridge,
  code: number,
  act: () => Promise<void> | void,
): Promise<unknown[]> {
  await bridge.settle()
  const before = bridge.commands(code).length
  await act()
  await bridge.settle()
  const sent = bridge.commands(code).slice(before)
  assert.equal(sent.length, 1, `Command ${code} is sent once`)
  if (sent[0] === undefined) {
    throw new Error('Missing sent command')
  }

  return sent[0]
}

export async function readsLastItem(
  items: Locator,
  place: string,
): Promise<void> {
  const last = items.last()
  await expect(last, `${place}: the list needs scrolling`).not.toBeInViewport({
    ratio: 0.99,
  })
  await last.scrollIntoViewIfNeeded()
  await expect(last, `${place}: the last item is readable`).toBeInViewport({
    ratio: 0.9,
  })
}

export async function readableStats(
  page: Page,
  place: string,
): Promise<{ labels: Box[]; values: Box[] }> {
  const labels = await boxesOf(await page.getByRole('term').all())
  const values = await boxesOf(await page.getByRole('definition').all())
  for (const [index, value] of values.entries()) {
    const label = labels[index]
    if (label === undefined) {
      throw new Error('Missing label box')
    }

    const apart = label.bottom <= value.y + 1 || label.right <= value.x + 1
    expect(apart, `${place}: value ${index} covers its label`).toBe(true)
  }

  return { labels, values }
}
