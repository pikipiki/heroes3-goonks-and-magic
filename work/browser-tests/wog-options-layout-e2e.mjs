import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import {
  assertInside,
  elementReference,
  focusedElement,
  forEachBrowser,
  openEngineBridge,
  savedLanguage,
} from './engine-bridge-fixture.mjs'
import { restingBox, swipe } from './touch-gestures.mjs'

const output = process.env.REVIEW_OUTPUT || '/tmp/goonk-options169-layout'
const sizes = [
  { width: 320, height: 568 },
  { width: 568, height: 320 },
  { width: 390, height: 844 },
  { width: 844, height: 390 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
]
const lobby = {
  mode: 'lobby',
  lobbyReady: true,
  lobbyHumanCount: 1,
  selectedMap: 'The King and Queen',
  selectedFaction: -1,
  difficulty: 1,
  maps: [
    {
      index: 0,
      name: 'The King and Queen',
      width: 144,
      height: 144,
      players: 2,
      castleChoice: true,
    },
  ],
  players: [],
  factions: [],
  wogOptionsEditable: true,
}
const rules = (count) => ({ ...lobby, wogOptions: Array(count).fill(-1) })
const report = {
  scope:
    'Mock bridge UI and actual mobile modules; no native engine behavior claim',
  cases: [],
}
mkdirSync(output, { recursive: true })

async function countRules({ bridge, region, summary }) {
  await bridge.replace(rules(6))
  await summary.tap()
  await region.waitFor()
  for (const count of [6, 7, 13, 14]) {
    await bridge.replace(rules(count))
    assert.equal(
      await region.getByRole('group').count(),
      count,
      count + '-choice engines retain their controls',
    )
    assert.equal(await region.getByRole('radio').count(), count * 3)
  }
}

async function swipeRules({ page, bridge, start, title }, size) {
  await title.scrollIntoViewIfNeeded()
  const before = await restingBox(title, bridge)
  const dock = await start.boundingBox()
  const bottom = size.width > size.height ? size.height : dock.y - 40
  const middle = before.x + 20
  await swipe(
    page,
    bridge,
    { x: middle, y: bottom - 24 },
    { x: middle, y: bottom - 144 },
  )
  const after = await restingBox(title, bridge)
  assert(
    before.y - after.y > 20,
    'Real touch swipe scrolls the rules: ' +
      JSON.stringify({ size, before, after }),
  )
}

async function keepStable({ page, bridge, region, last }) {
  await region.getByRole('radio').last().focus()
  const focused = await focusedElement(page)
  assert.match(focused, /^radio/)
  const input = await elementReference(region.getByRole('radio').last())
  const before = await restingBox(last, bridge)
  for (let update = 0; update < 100; update += 1)
    await bridge.replace(rules(14))
  assert.equal(
    await elementReference(region.getByRole('radio').last()),
    input,
    'No remount on repeated bridge updates',
  )
  assert.equal(await focusedElement(page), focused, 'No focus loss')
  assert.deepEqual(await last.boundingBox(), before, 'No scroll jump')
}

async function checkSize(journey, size, name) {
  const { page, bridge, title, maps, last } = journey
  await page.setViewportSize(size)
  await bridge.settle()
  await maps.scrollIntoViewIfNeeded()
  if (size.width < size.height) {
    const panel = await maps.boundingBox()
    const right = size.width - panel.x - panel.width
    assert(
      Math.abs(panel.x - right) <= 2,
      'Portrait setup panels stay centered: ' +
        JSON.stringify({ panel, right }),
    )
  }
  if (name === 'chromium') await swipeRules(journey, size)
  await last.scrollIntoViewIfNeeded()
  const target = await last.boundingBox()
  assertInside(target, { x: 0, y: 0, ...size }, 'Last rule stays reachable')
  await keepStable(journey)
  await page.screenshot({
    path: path.join(
      output,
      `wog-options-${name}-${size.width}x${size.height}.png`,
    ),
  })
  report.cases.push({ name, ...size, target })
  assert(await title.count())
}

async function acknowledgeRule({ page, bridge, region, start, last }) {
  const choice = region
    .getByRole('group')
    .last()
    .getByRole('radio', { name: 'Oui' })
  const label = region
    .getByRole('group')
    .last()
    .getByText('Oui', { exact: true })
  await label.scrollIntoViewIfNeeded()
  const box = await restingBox(label, bridge)
  const middle = box.y + box.height / 2
  await page.touchscreen.tap(box.x + box.width / 2, middle - 21.5)
  await bridge.lastCommand([109, 13, 1])
  assert(await start.isDisabled(), 'Start waits for the native acknowledgement')
  assert(await choice.isDisabled())
  await bridge.replace({ ...lobby, wogOptions: [...Array(13).fill(-1), 1] })
  assert(await choice.isChecked())
  assert(await choice.isEnabled())
  assert(await start.isEnabled())
  const other = await last.boundingBox()
  const edge = other.y + other.height / 2 + 21.5
  await page.touchscreen.tap(other.x + other.width / 2, edge)
  await bridge.lastCommand([109, 13, 0])
  await bridge.patch({ mode: 'load' })
  assert.equal(
    await page.getByRole('button', { name: 'Options WoG' }).count(),
    0,
    'Saved games cannot be reconfigured',
  )
  assert(await last.isHidden())
}

await forEachBrowser(async ({ name, browser }) => {
  const page = await browser.newPage({
    viewport: sizes[2],
    hasTouch: true,
    storageState: savedLanguage('fr'),
  })
  const bridge = await openEngineBridge(page)
  const region = page.getByRole('region', { name: 'Options WoG' })
  const journey = {
    page,
    bridge,
    region,
    summary: page.getByRole('button', { name: 'Options WoG' }),
    title: page.getByRole('heading', { name: 'Difficulté' }),
    maps: page.getByRole('button', { name: /Parcourir les cartes/ }),
    start: page.getByRole('button', { name: 'Commencer l’aventure' }),
    last: region.getByRole('group').last().getByText('Non', { exact: true }),
  }
  await countRules(journey)
  for (const size of sizes) await checkSize(journey, size, name)
  await acknowledgeRule(journey)
  assert.deepEqual(bridge.errors, [])
  console.log(
    'PASS',
    name,
    'options UI: legacy six-option fallback, fourteen rules, six viewports, stable DOM/focus/scroll and native acknowledgement',
  )
})
writeFileSync(
  path.join(output, 'result.json'),
  JSON.stringify({ passed: true, ...report }, null, 2),
)
