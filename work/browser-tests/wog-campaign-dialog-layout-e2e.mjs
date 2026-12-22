import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import path from 'node:path'
import {
  mapState,
  openCampaignDialog,
  questState,
  sizes,
} from './campaign-dialog-fixture.mjs'
import {
  assertInside,
  elementReference,
  forEachBrowser,
} from './engine-bridge-fixture.mjs'
import { restingBox, swipe } from './touch-gestures.mjs'

const output = process.env.REVIEW_OUTPUT || '/tmp/goonk-campaign-dialog-layout'
const lines = Array.from(
  { length: 60 },
  (_unused, index) =>
    `${index + 1}. Lydorie follows the path through the invisible maze. The choice changes the quest and its reward.`,
)
const quest = questState({
  queryId: 42,
  title: 'Cave of Gerfrex',
  lines,
  choices: [],
  cancel: true,
})
const nextQuest = questState({
  ...quest.dialogPresentation,
  queryId: 43,
  lines: ['The quest continues.'],
})
mkdirSync(output, { recursive: true })

async function scrollText(journey, name, size) {
  const { page, bridge, panel, first, last, confirm } = journey
  const dialog = await panel.boundingBox()
  const start = await first.boundingBox()
  assertInside(start, dialog, 'Beginning of long text is reachable')
  assert(
    (await last.boundingBox()).y > size.height + 100,
    'The long text overflows its panel',
  )
  const middle = start.x + start.width / 2
  if (name === 'chromium') {
    const span = Math.min(
      ...[size.height, (await confirm.boundingBox()).y].filter(
        (edge) => edge > start.y + 60,
      ),
    )
    const point = (share) => ({
      x: middle,
      y: start.y + (span - start.y) * share,
    })
    await swipe(page, bridge, point(0.8), point(0.2))
  } else {
    await page.mouse.move(middle, start.y + 20)
    await page.mouse.wheel(0, 100)
  }
  const moved = await restingBox(first, bridge)
  assert(
    moved.y < start.y - 20,
    'The text scrolls: ' + JSON.stringify({ size, start, moved }),
  )
  return moved
}

async function answerOnce({ bridge, panel, first, confirm }, resting) {
  const reference = await elementReference(first)
  await bridge.clear()
  await bridge.update(
    ...Array.from({ length: 40 }, (_unused, day) => ({ ...quest, day })),
  )
  await confirm.dblclick()
  await bridge.update(mapState(true), quest)
  assert.equal(
    await elementReference(first),
    reference,
    'The text stays mounted',
  )
  assert.equal(
    (await first.boundingBox()).y,
    resting.y,
    'The text keeps its scroll position',
  )
  assert(await panel.isVisible())
  assert(await confirm.isDisabled())
  assert.deepEqual(bridge.commands(), [[1]], 'Exactly one answer per query')
}

async function continueQuest({ page, bridge, panel, confirm }, size, picture) {
  await bridge.update(mapState(false))
  assert(await panel.isVisible(), 'No transient final-state map frame')
  await bridge.update(nextQuest)
  await page.getByText('The quest continues.').waitFor()
  assert(await confirm.isEnabled())
  const box = await confirm.boundingBox()
  assert(box.width >= 44 && box.height >= 44)
  assertInside(box, { x: 0, y: 0, ...size }, 'Confirmation stays reachable')
  await page.screenshot({ path: path.join(output, picture) })
}

async function leaveQuest({ bridge, panel, confirm }) {
  for (let frame = 0; frame < 9; frame += 1)
    await bridge.update(mapState(false))
  await panel.waitFor({ state: 'hidden' })
  await bridge.update(quest, mapState(true), quest)
  await panel.waitFor()
  assert(
    await confirm.isEnabled(),
    'A suspension without an answer restores the buttons',
  )
  await bridge.update({ mode: 'battle', campaignPending: true })
  await panel.waitFor({ state: 'hidden' })
  await bridge.update(mapState(false))
}

await forEachBrowser(async ({ name, browser }) => {
  const context = await browser.newContext({ hasTouch: true })
  for (const size of sizes) {
    const page = await context.newPage()
    await page.setViewportSize(size)
    const bridge = await openCampaignDialog(page)
    const panel = page.getByRole('dialog')
    const journey = {
      page,
      bridge,
      panel,
      confirm: panel.getByRole('button', { name: /(Yes|Confirm|Continue)$/ }),
      first: panel.getByText(/^1\. Lydorie/),
      last: panel.getByText(/^60\. Lydorie/),
    }
    await bridge.update(quest)
    await journey.first.waitFor()
    await answerOnce(journey, await scrollText(journey, name, size))
    await continueQuest(
      journey,
      size,
      `${name}-${size.width}x${size.height}.png`,
    )
    await leaveQuest(journey)
    assert.deepEqual(bridge.errors, [])
    await page.close()
  }
  console.log(
    'PASS',
    name,
    'seven sizes, real Chromium touch scroll, stable quest transitions, one answer per query',
  )
})
