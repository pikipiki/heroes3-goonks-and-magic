import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import {
  assertInside,
  elementReference,
  forEachBrowser,
  openEngineBridge,
} from './engine-bridge-fixture.mjs'
import { restingBox, swipe } from './touch-gestures.mjs'

const output = process.env.REVIEW_OUTPUT || '/tmp/goonk-campaign183-catalogue'
const sizes = [
  { width: 320, height: 568 },
  { width: 568, height: 320 },
  { width: 390, height: 844 },
  { width: 844, height: 390 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 820, height: 1180 },
]
const catalogue = {
  mode: 'campaign',
  lobbyReady: true,
  campaigns: Array.from({ length: 30 }, (_unused, index) => ({
    index,
    name: `Campagne ${index + 1} — Les terres oubliées des Goonks`,
  })),
}
const results = []
mkdirSync(output, { recursive: true })

async function checkCatalogue({ page, bridge, kind, size }) {
  const campaign = (index) =>
    page.getByRole('button', {
      name: new RegExp(`^Campa(gne|ign) ${index + 1} `),
    })
  const exit = page.getByRole('main').getByRole('button', { name: 'Close' })
  await page.setViewportSize(size)
  await bridge.replace(catalogue)
  for (const index of [0, 29]) {
    await campaign(index).tap()
    await bridge.lastCommand([52, index])
  }
  const box = await exit.boundingBox()
  assert(box.width >= 48 && box.height >= 48)
  assertInside(box, { x: 0, y: 0, ...size }, 'The exit stays on screen')
  assert.equal(await exit.count(), 1)
  const last = campaign(28)
  const reference = await elementReference(last)
  const before = await restingBox(last, bridge)
  assert(
    (await campaign(0).boundingBox()).y < 0,
    'The long catalogue has scrolled',
  )
  for (let update = 0; update < 12; update += 1) await bridge.replace(catalogue)
  assert.equal(
    await elementReference(last),
    reference,
    'The list stays mounted',
  )
  assert.deepEqual(
    await last.boundingBox(),
    before,
    'The list keeps its scroll position',
  )
  if (kind === 'chromium') {
    const middle = before.x + before.width / 2
    await swipe(
      page,
      bridge,
      { x: middle, y: before.y - 120 },
      { x: middle, y: before.y },
    )
    assert(
      (await restingBox(last, bridge)).y > before.y + 20,
      'A finger scrolls the catalogue',
    )
  }
  await exit.tap()
  await bridge.lastCommand([0])
  results.push({ kind, ...size })
}

await forEachBrowser(async ({ name: kind, browser }) => {
  const page = await browser.newPage({ viewport: sizes[0], hasTouch: true })
  const bridge = await openEngineBridge(page)
  for (const size of sizes) await checkCatalogue({ page, bridge, kind, size })
  assert.deepEqual(bridge.errors, [])
  await page.screenshot({ path: path.join(output, kind + '.png') })
  console.log(
    'PASS',
    kind,
    '30 campaigns, first/last buttons, one exit, touch scroll and stable list across seven sizes',
  )
})
writeFileSync(
  path.join(output, 'result.json'),
  JSON.stringify(
    {
      passed: true,
      scope:
        'Mobile catalogue only; 30 entries, first/last buttons, one exit and stable list across state updates on Chromium/WebKit.',
      results,
    },
    null,
    2,
  ),
)
