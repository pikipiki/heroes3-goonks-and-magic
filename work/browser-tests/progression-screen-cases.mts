import assert from 'node:assert/strict'

import type { MatrixCase } from './material-screen-cases.types.mts'
import type { Page } from 'playwright'
import type {} from './material-matrix-globals.d.mts'
import type {
  ProgressionState,
  ProgressionChoice,
} from './progression-screen-cases.types.mts'

const towerChoices = [
  {
    label: 'Paingpaing\nVitality\n3 000 gold',
    familyId: 1,
    familyName: 'Paingpaing',
    selectable: true,
    selected: true,
  },
  {
    label: 'DioupDioup\nPower\n3 000 gold',
    familyId: 2,
    familyName: 'DioupDioup',
    selectable: true,
    selected: false,
  },
  {
    label: 'DioupDioup\nWard\n3 000 gold',
    familyId: 2,
    familyName: 'DioupDioup',
    selectable: false,
    selected: false,
  },
]

function progressionState(
  progression: string,
  title: string,
  choices: ProgressionChoice[],
): ProgressionState {
  return {
    mode: 'dialog',
    windowToken: 100,
    dialogPresentation: {
      progression,
      queryId: 42,
      title,
      choices,
      lines: ['Choose an improvement before purchasing.'],
    },
  }
}

export const progressionScreenCases = [
  [
    'progression-tower',
    progressionState('tower', 'Emerald Tower', towerChoices),
  ],
  [
    'progression-family',
    progressionState('tower', 'Emerald Tower', towerChoices),
  ],
  [
    'progression-banners',
    progressionState('banners', 'Banner Outfitter', [
      { label: 'Assault Banner', selectable: true, selected: false },
      { label: 'Warding Banner', selectable: false, selected: false },
    ]),
  ],
] satisfies MatrixCase[]

export async function assertProgressionScreen(
  page: Page,
  screen: string,
): Promise<void> {
  const panel = page.locator('.progression-choices')
  const confirm = panel.locator('[data-progression-confirm]')
  await panel.waitFor()
  if (screen === 'progression-family') {
    await panel.getByRole('combobox').press('Enter')
    await page.getByRole('option', { name: 'DioupDioup', exact: true }).click()
    await panel.locator('[data-progression-choice="1"]').waitFor()
    assert(await panel.locator('[data-progression-choice="2"]').isDisabled())
    assert(await confirm.isDisabled())
    assert.deepEqual(
      await page.evaluate(() => calls.filter(([command]) => command === 98)),
      [[98, 1, 42, 0, 0, 0]],
    )
    if (process.env.UI_MATRIX_CAPTURE_SOURCE !== 'reference') {
      assert.equal(
        await panel.locator('[data-progression-choice="0"]').count(),
        0,
      )
    }
    return
  }
  if (screen === 'progression-banners') {
    assert.equal(await panel.getByRole('combobox').count(), 0)
    assert(await confirm.isDisabled())
    assert(await panel.locator('[data-progression-choice="1"]').isDisabled())
    return
  }
  assert.equal(
    await panel
      .locator('[data-progression-choice="0"]')
      .getAttribute('aria-pressed'),
    'true',
  )
  assert(await confirm.isEnabled())
}

export async function assertProgressionReceipt(
  page: Page,
  state: ProgressionState,
): Promise<void> {
  const panel = page.locator('.progression-choices')
  const confirm = panel.locator('[data-progression-confirm]')
  const accepted = {
    ...state,
    dialogPresentation: {
      ...state.dialogPresentation,
      choices: state.dialogPresentation.choices.map((choice, index) => ({
        ...choice,
        selected: index === 1,
      })),
    },
  }
  const retained = await panel.evaluate((section, current) => {
    const option = '[data-progression-choice="1"]'
    const field = '.progression-family [role=combobox]'
    const choice = section.querySelector(option)
    const select = section.querySelector(field)
    const scroller = section.querySelector('.progression-scroll')
    if (scroller === null) {
      throw new Error('Missing progression scroll area')
    }

    const top = scroller.scrollTop
    for (let count = 0; count < 40; count++) {
      dispatchEvent(new CustomEvent('goonk-state', { detail: current }))
    }
    return (
      choice === section.querySelector(option) &&
      select === section.querySelector(field) &&
      top === scroller.scrollTop
    )
  }, accepted)
  assert(
    retained,
    'The same selections and scroll survive repeated motor updates',
  )
  assert(await confirm.isEnabled())
  await confirm.tap()
  assert.deepEqual(
    await page.evaluate(() => calls.filter(([command]) => command === 99)),
    [[99, 1, 42, 0, 0, 0]],
  )
  await page.evaluate(() => {
    dispatchEvent(new CustomEvent('goonk-state', { detail: { mode: 'map' } }))
  })
  await panel.waitFor({ state: 'detached' })
}
