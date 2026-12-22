import { userEvent, within } from 'storybook/test'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createDialogPresentation } from '../../web/dialog-presentation.mjs'
import { localeSession } from '../../web/locale-state.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import {
  mountDialog,
  stubCanvasContext,
} from './dialog-presentation-fixtures.mjs'

beforeEach(() => {
  localeSession.language = 'en'
  stubCanvasContext()
})
afterEach(() => {
  vi.restoreAllMocks()
  installScreenComponents().dispose()
  document.body.replaceChildren()
})

it('removes the skill chooser in the tree and remounts it on return', async () => {
  const view = mountDialog(createDialogPresentation)
  view.dialog.update({
    mode: 'dialog',
    dialogKind: 'commander',
    windowToken: 4,
    dialogPresentation: {
      title: 'Commander',
      queryId: 1,
      choices: [
        {
          label: 'Attack',
          description: 'More attack',
          inspectable: true,
          skillId: 0,
        },
      ],
      unit: {
        name: 'Paladin',
        attack: 5,
        defense: 4,
        damageMin: 1,
        damageMax: 3,
        health: 30,
        speed: 6,
      },
      commanderTree: { abilities: [], skills: [], masterRank: 4, maxRank: 5 },
    },
  })
  const user = userEvent.setup()
  const screen = within(view.root)
  const choiceName = 'Commander skill'
  let before
  for (let cycle = 0; cycle < 3; cycle++) {
    const chooser = screen.getByRole('combobox', { name: choiceName })
    expect(chooser).not.toBe(before)
    before = chooser
    await user.click(
      screen.getByRole('button', { name: 'Specialization tree', exact: true }),
    )
    expect(screen.queryAllByLabelText(choiceName)).toHaveLength(0)
    expect(
      screen.getByRole('region', { name: 'Commander specialization tree' }),
    ).toBeTruthy()
    await user.click(screen.getByRole('button', { name: 'Back', exact: true }))
    expect(
      screen.queryByRole('region', { name: 'Commander specialization tree' }),
    ).toBeNull()
  }
  expect(view.command).not.toHaveBeenCalled()
})
