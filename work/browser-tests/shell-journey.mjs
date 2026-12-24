import assert from 'node:assert/strict'
import { expect } from '../../tests/quality/node_modules/playwright/test.mjs'
import {
  eventually,
  forEachBrowser,
  openEngineBridge,
  savedLanguage,
  visibleBox,
} from './engine-bridge-fixture.mjs'

export const isPortrait = ({ width, height }) => height > width

export async function eachLanguage(run, { settings = {}, ...options } = {}) {
  await forEachBrowser(async ({ name, browser }) => {
    for (const language of ['fr', 'en']) {
      const storageState = savedLanguage(language)
      const saved = Object.entries(settings)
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

const problemOf = async (check) => {
  try {
    await check()
    return ''
  } catch (error) {
    return error.stack
  }
}

export const settled = (check, place) =>
  eventually(
    () => problemOf(check),
    (problem) => !problem,
    place,
    8000,
  )

export async function atRest({ page, bridge }) {
  const layout = () =>
    page
      .getByRole('region', { name: /^Heroes Goonk/ })
      .ariaSnapshot({ mode: 'ai', boxes: true })
  let previous = ''
  const unchanged = async () => {
    await bridge.settle()
    await bridge.settle()
    const before = previous
    previous = await layout()
    return previous === before
  }
  await expect.poll(unchanged, { timeout: 8000 }).toBe(true)
}

export async function resize(scene, viewport) {
  await scene.page.setViewportSize(viewport)
  await atRest(scene)
}

export async function show(scene, state) {
  await scene.bridge.replace(state)
  await atRest(scene)
}

export const boxOf = (locator) => visibleBox(locator, 'The element is shown')

export const boxesOf = async (locators) =>
  Promise.all(locators.map((locator) => boxOf(locator)))

export const centre = (box) => ({
  left: box.x + box.width / 2,
  top: box.y + box.height / 2,
})

export function expectOnScreen(box, { width, height }, place) {
  const inside =
    box.x >= -1 &&
    box.y >= -1 &&
    box.right <= width + 1 &&
    box.bottom <= height + 1
  expect(inside, `${place} ${JSON.stringify(box)}`).toBe(true)
}

export function expectAcross(box, { width }, place) {
  expect(box.x, place).toBeGreaterThanOrEqual(0)
  expect(box.right, place).toBeLessThanOrEqual(width + 0.5)
}

export function expectSameLine(first, second, place) {
  expect(Math.abs(first.y - second.y), place).toBeLessThan(1)
}

export async function sendsOnce(bridge, code, act) {
  await bridge.settle()
  const before = bridge.commands(code).length
  await act()
  await bridge.settle()
  const sent = bridge.commands(code).slice(before)
  assert.equal(sent.length, 1, `Command ${code} is sent once`)
  return sent[0]
}

export async function readsLastItem(items, place) {
  const last = items.last()
  await expect(last, `${place}: the list needs scrolling`).not.toBeInViewport({
    ratio: 0.99,
  })
  await last.scrollIntoViewIfNeeded()
  await expect(last, `${place}: the last item is readable`).toBeInViewport({
    ratio: 0.9,
  })
}

export async function readableStats(page, place) {
  const labels = await boxesOf(await page.getByRole('term').all())
  const values = await boxesOf(await page.getByRole('definition').all())
  for (const [index, value] of values.entries()) {
    const label = labels[index]
    const apart = label.bottom <= value.y + 1 || label.right <= value.x + 1
    expect(apart, `${place}: value ${index} covers its label`).toBe(true)
  }
  return { labels, values }
}
