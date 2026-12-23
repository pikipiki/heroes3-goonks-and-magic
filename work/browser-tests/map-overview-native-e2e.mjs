import assert from 'node:assert/strict'
import { expect } from '../../tests/quality/node_modules/playwright/test.mjs'
import { PNG } from '../../tests/quality/node_modules/pngjs/lib/png.js'
import { openNativeJourney, startScenario } from './native-journey.mjs'

const browserName = process.env.BROWSER || 'chromium'
const layouts = [
  { width: 390, height: 844 },
  { width: 844, height: 390 },
  { width: 320, height: 568 },
]
const [upright] = layouts
const report = { layouts: [] }

function classifyPixels(image) {
  const { data, width, height } = PNG.sync.read(image)
  const totals = { terrain: 0, black: 0, gold: 0 }
  for (let offset = 0; offset < data.length; offset += 4) {
    const [red, green, blue] = data.subarray(offset, offset + 3)
    if (green > red * 1.15 && green > blue * 1.2) totals.terrain += 1
    if (red + green + blue < 45) totals.black += 1
    if (red > 200 && green > 170 && blue < 190) totals.gold += 1
  }
  return { ...totals, hidden: totals.black / (width * height) }
}

const heroState = ({ heroId, movement, hasPath }) => ({
  heroId,
  movement,
  hasPath: Boolean(hasPath),
})

async function verifyLayout({ page, words }, overview, viewport) {
  await page.setViewportSize(viewport)
  await expect(overview).toBeInViewport({ ratio: 0.99 })
  await expect
    .poll(async () => {
      const [map, tool] = await Promise.all([
        overview.boundingBox(),
        page.getByRole('button', { name: words.centre }).boundingBox(),
      ])
      return (
        map.x >= tool.x + tool.width ||
        map.x + map.width <= tool.x ||
        map.y >= tool.y + tool.height
      )
    }, 'The minimap leaves the touch controls free')
    .toBe(true)
  await expect
    .poll(async () => {
      const pixels = classifyPixels(await overview.screenshot())
      return {
        terrain: pixels.terrain > 10,
        unexplored: pixels.hidden > 0.35,
        camera: pixels.gold > 5,
      }
    })
    .toEqual({ terrain: true, unexplored: true, camera: true })
  report.layouts.push({ ...viewport, box: await overview.boundingBox() })
}

async function verifyCamera({ page, engine, words }, overview) {
  const initial = heroState(engine.current())
  const { viewport: start } = engine.current().mapOverview
  await page.setViewportSize(upright)
  const { width, height } = await overview.boundingBox()
  await overview.tap({ position: { x: width * 0.72, y: height * 0.68 } })
  await engine.until(
    ({ mapOverview: { viewport } }) =>
      viewport.x > start.x + 30 && viewport.y > start.y + 30,
    'A touch on the minimap moves the camera',
  )
  assert.deepEqual(heroState(engine.current()), initial)
  await page.getByRole('button', { name: words.centre }).tap()
  await engine.until(
    ({ mapOverview: { viewport } }) =>
      Math.abs(viewport.x - start.x) < 4 && Math.abs(viewport.y - start.y) < 4,
    'The camera returns to the hero',
  )
  await overview.focus()
  await page.keyboard.press('ArrowRight')
  await engine.until(
    ({ mapOverview: { viewport } }) => viewport.x > start.x + 5,
    'An arrow key moves the camera',
  )
  assert.deepEqual(heroState(engine.current()), initial)
}

const journey = await openNativeJourney({
  browserName,
  language: 'fr',
  viewport: upright,
})
try {
  await startScenario(journey, 'Goonks — Trésors de WoG')
  const { mapOverview } = journey.engine.current()
  assert.equal(mapOverview.width, 144)
  assert.equal(mapOverview.height, 144)
  const overview = journey.page.getByRole('group', {
    name: /^Vue d’ensemble de la carte/,
  })
  await verifyCamera(journey, overview)
  for (const viewport of layouts)
    await verifyLayout(journey, overview, viewport)
  assert.deepEqual(journey.errors, [])
  console.log('PASS native minimap', browserName, JSON.stringify(report))
} catch (error) {
  await journey.page.screenshot({
    path: `/tmp/goonk-minimap-failure-${browserName}.png`,
  })
  throw error
} finally {
  await journey.close()
}
