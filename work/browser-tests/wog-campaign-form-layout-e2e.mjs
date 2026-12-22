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
  focusedElement,
  forEachBrowser,
} from './engine-bridge-fixture.mjs'
import { restingBox } from './touch-gestures.mjs'

const output = process.env.REVIEW_OUTPUT || '/tmp/goonk-campaign-form-layout'
const typed = 'Wake of Gods!'
const question = (scriptDialog) =>
  questState({
    queryId: scriptDialog.queryId,
    title: 'Campaign question',
    lines: ['Find the words that open the gate.'],
    choices: [],
    scriptDialog,
  })
const text = {
  queryId: 71,
  kind: 'extended',
  inputLabel: 'Your answer',
  canCancel: true,
  choices: [],
  selection: 0,
}
const rewards = {
  queryId: 72,
  kind: 'checklist',
  text: 'Choose your rewards',
  multiple: true,
  initial: 5,
  canCancel: false,
  choices: Array.from({ length: 12 }, (_unused, index) => ({
    value: 1 << index,
    label: 'Reward ' + (index + 1),
    hint: 'This choice changes the quest reward.',
  })),
}
const pictures = {
  queryId: 73,
  kind: 'pictures',
  canCancel: false,
  selection: 1,
  pictures: [
    { rect: { x: 1, y: 1, w: 82, h: 82 } },
    { rect: { x: 100, y: 1, w: 82, h: 82 } },
  ],
  choices: [
    { value: 1, label: 'Left artifact' },
    { value: 0, label: 'Right artifact' },
  ],
}
mkdirSync(output, { recursive: true })

async function answerText({ page, bridge, input, confirm, panel }, size) {
  await bridge.clear()
  await bridge.update(question(text))
  await input.fill('Wake of Gods')
  await input.press('End')
  await input.press('!')
  await bridge.settle()
  assert.deepEqual(
    bridge.recorded('native-key'),
    [],
    'SDL does not receive the text keyboard',
  )
  const reference = await elementReference(input)
  const expectDraft = async () => {
    assert.equal(
      await elementReference(input),
      reference,
      'The typed answer stays mounted',
    )
    assert.equal(await input.inputValue(), typed)
  }
  await bridge.update(
    ...Array.from({ length: 40 }, (_unused, day) => ({
      ...question(text),
      day,
    })),
  )
  await expectDraft()
  assert.match(
    await focusedElement(page),
    /^textbox "Your answer"/,
    'Focus survives updates',
  )
  assert.deepEqual(bridge.recorded('draft').at(-1), [
    { queryId: 71, selection: 0, text: typed },
  ])
  const box = await confirm.boundingBox()
  assert(box.width >= 44 && box.height >= 44)
  assertInside(box, { x: 0, y: 0, ...size }, 'Confirmation stays reachable')
  await confirm.dblclick()
  await bridge.settle()
  assert.deepEqual(bridge.recorded('reply'), [
    [{ queryId: 71, selection: 0, text: typed }],
  ])
  await bridge.update(
    ...Array(12).fill({
      mode: 'dialog',
      dialogKind: '',
      campaignPending: true,
    }),
  )
  assert(
    await panel.isVisible(),
    'A native dialog without presentation retains the form',
  )
  await expectDraft()
  assert(await confirm.isDisabled())
}

async function answerChecklist({ page, bridge, panel, confirm }) {
  await bridge.clear()
  await bridge.update(question(rewards))
  const last = panel.getByRole('checkbox', { name: /^Reward 12 / })
  await last.waitFor()
  assert.equal(
    await panel.getByRole('button', { name: /(Cancel|No|Close)$/ }).count(),
    0,
  )
  await last.scrollIntoViewIfNeeded()
  await last.check()
  await confirm.tap()
  await bridge.settle()
  assert.deepEqual(bridge.recorded('reply'), [
    [{ queryId: 72, selection: 2053, text: '' }],
  ])
  assert.equal(await page.getByRole('dialog').count(), 1)
}

async function answerPictures({ page, bridge, panel, confirm }) {
  await bridge.clear()
  await bridge.update(question(pictures))
  const right = panel.getByRole('radio', { name: 'Right artifact' })
  const label = panel.getByText('Right artifact', { exact: true })
  await label.scrollIntoViewIfNeeded()
  assert.equal(await right.isChecked(), false)
  await label.hover()
  await page.mouse.wheel(0, 600)
  const caption = await restingBox(label, bridge)
  await page.touchscreen.tap(caption.x + 20, caption.y + caption.height + 60)
  assert(await right.isChecked(), 'Tapping the illustration selects it')
  await confirm.tap()
  await bridge.settle()
  assert.deepEqual(bridge.recorded('reply'), [
    [{ queryId: 73, selection: 0, text: '' }],
  ])
}

async function restoreDraft({ bridge, input, panel }) {
  const leave = async () => {
    await bridge.update(mapState(false))
    await panel.waitFor({ state: 'hidden' })
  }
  await leave()
  await bridge.update(
    question({ ...text, draft: { selection: 0, text: 'Saved answer' } }),
  )
  assert.equal(await input.inputValue(), 'Saved answer')
  await leave()
  await bridge.update(question(text))
  assert.equal(
    await input.inputValue(),
    '',
    'A reused query ID in a new game starts empty',
  )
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
      input: panel.getByRole('textbox', { name: 'Your answer' }),
      confirm: panel.getByRole('button', { name: /Confirm$/ }),
    }
    await answerText(journey, size)
    await answerChecklist(journey)
    await answerPictures(journey)
    await page.screenshot({
      path: path.join(output, `${name}-${size.width}x${size.height}.png`),
    })
    await restoreDraft(journey)
    assert.deepEqual(bridge.errors, [])
    await page.close()
  }
  console.log(
    'PASS',
    name,
    'seven sizes, text keyboard isolation, stable draft/focus, twelve choices and single reply',
  )
})
