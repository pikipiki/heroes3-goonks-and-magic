import assert from 'node:assert/strict'
import {
  eventually,
  expectClass,
  focusedElement,
} from './engine-bridge-fixture.mjs'

import type { Page } from 'playwright-core'
import type { EngineBridge } from './engine-bridge-fixture.mjs'
import type { ModalJourney } from './modal-boundary-stack.types.mts'

export function createJourney(page: Page, bridge: EngineBridge): ModalJourney {
  const panel: ModalJourney['panel'] = (name) =>
    page.getByRole('dialog', { name, exact: true })
  const button: ModalJourney['button'] = (name, label) =>
    panel(name).getByRole('button', { name: label, exact: true })
  const background = page.getByRole('button', { name: 'Map action' })
  const permanent = page.getByRole('complementary', { includeHidden: true })
  const focused: ModalJourney['focused'] = (expected, message) =>
    eventually(
      () => focusedElement(page),
      (value) => value.startsWith(expected),
      message,
    )
  const inside: ModalJourney['inside'] = (name, message) =>
    eventually(
      () => panel(name).ariaSnapshot({ mode: 'ai' }),
      (tree) => tree.includes('[active]'),
      message,
    )
  return {
    page,
    bridge,
    panel,
    button,
    background,
    focused,
    inside,
    run: (...commands) => bridge.replace(commands),
    preserved: async () =>
      assert.notEqual(
        await permanent.getAttribute('inert'),
        null,
        'The permanently inert region stays inert',
      ),
    counted: async (kind, expected) => {
      await eventually(
        () => bridge.recorded(kind).length,
        (count) => count >= expected.length,
        kind + ' events',
      )
      await bridge.settle()
      assert.deepEqual(bridge.recorded(kind), expected, kind)
    },
  }
}

export async function expectMaterial(
  { page, panel }: ModalJourney,
  name: string,
): Promise<void> {
  await panel(name).waitFor()
  await expectClass(
    panel(name),
    'MuiDialog-paper',
    name + ' is a real MUI Dialog paper',
  )
  const surfaces = page.getByRole('presentation').filter({ has: panel(name) })
  const classes = []
  for (const layer of await surfaces.all())
    classes.push(await layer.getAttribute('class'))
  assert.match(
    classes.join(' '),
    /\bMuiDialog-(root|container)\b/,
    name + ' owns its MUI surface',
  )
}

async function expectTop(
  journey: ModalJourney,
  name: string,
  covered: readonly string[],
): Promise<void> {
  const { panel, preserved, background } = journey
  await expectMaterial(journey, name)
  await preserved()
  assert.equal(await background.count(), 0, 'MUI isolates the background')
  for (const lower of covered)
    assert.equal(await panel(lower).count(), 0, lower + ' is excluded')
}

export async function stackThreeLevels(
  journey: ModalJourney,
  nested: boolean,
): Promise<void> {
  const { button, run } = journey
  await run(['compose', nested])
  await journey.preserved()
  await run(['open', 'army'])
  await expectTop(journey, 'army', [])
  await button('army', 'Close').focus()
  await run(['open', 'upgrade'])
  await expectTop(journey, 'upgrade', ['army'])
  await button('upgrade', 'Close').focus()
  await run(['open', 'confirm'])
  await expectTop(journey, 'confirm', ['upgrade', 'army'])
  await run(['reorder', nested])
  await expectTop(journey, 'confirm', ['upgrade', 'army'])
}

export async function trapInput(journey: ModalJourney): Promise<void> {
  const { page, bridge, button, focused, inside, counted } = journey
  const covered = page.getByText('Map action')
  await covered.focus()
  await inside('confirm', 'MUI returns focus to the top dialog')
  const box = await covered.boundingBox()
  if (box === null) {
    throw new Error('Missing bounds for the covered map action')
  }

  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
  await counted('background', [])
  await bridge.clear()
  await assert.rejects(
    covered.click({ trial: true, timeout: 400 }),
    /intercepts pointer events/,
    'The covered command receives no pointer',
  )
  await button('confirm', 'Close').focus()
  await page.keyboard.press('Tab')
  await focused('button "Choose"', 'Tab wraps to the first control')
  await page.keyboard.press('Shift+Tab')
  await focused('button "Close"', 'Shift+Tab wraps to the last control')
  await button('confirm', 'Choose').click()
  await counted('choose', [['confirm']])
}

export async function closeInOrder(journey: ModalJourney): Promise<void> {
  const { run, focused, inside, panel, background, preserved } = journey
  await run(['close', 'confirm'])
  await expectTop(journey, 'upgrade', ['army'])
  await inside('upgrade', 'Focus returns to the second dialog')
  await focused('button "Close"', 'Focus returns to the second trigger')
  await run(['close', 'upgrade'])
  await expectTop(journey, 'army', [])
  await inside('army', 'Focus returns to the first dialog')
  await focused('button "Close"', 'Focus returns to the first trigger')
  await run(['close', 'army'])
  await panel('army').waitFor({ state: 'hidden' })
  await background.waitFor()
  await preserved()
  await focused('button "Open army"', 'Focus returns to the launcher')
}

export async function closeOutOfOrder(
  journey: ModalJourney,
  nested: boolean,
): Promise<void> {
  const { run, button, inside, panel, background, preserved } = journey
  await run(['compose', nested], ['open', 'army'])
  await button('army', 'Close').focus()
  await run(['open', 'upgrade'], ['open', 'confirm'], ['close', 'upgrade'])
  const visible = nested ? 'army' : 'confirm'
  await panel(visible).waitFor()
  await inside(visible, 'Focus stays inside the visible top')
  await run(['close', 'confirm'])
  await panel('army').waitFor()
  await inside('army', 'Focus skips the closed middle')
  await run(['open', 'upgrade'], ['open', 'confirm'], ['close', 'army'])
  await (nested ? background : panel('confirm')).waitFor()
  await run(['remove', 'confirm'])
  await (nested ? background : panel('upgrade')).waitFor()
  await run(['close', 'upgrade'])
  await background.waitFor()
  await preserved()
}
