import { userEvent, within } from 'storybook/test'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createDialogPresentation } from '../../web/dialog-presentation.mjs'
import { localeSession } from '../../web/locale-state.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { chooseOption, materialField } from './mobile-user-fixtures.mts'
import {
  mountDialog,
  stubCanvasContext,
} from './dialog-presentation-fixtures.mts'

interface DialogScreen {
  getByRole(
    role: string,
    options?: { name?: string | RegExp; exact?: boolean },
  ): HTMLElement
  queryByRole(
    role: string,
    options?: { name?: string | RegExp },
  ): HTMLElement | null
  queryAllByLabelText(text: string | RegExp): HTMLElement[]
  getByText(text: string | RegExp): HTMLElement
  findByText(text: string | RegExp): Promise<HTMLElement>
  queryByText(text: string | RegExp): HTMLElement | null
}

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
  const screen: DialogScreen = within(view.root)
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

it('keeps the scroll position of the tree when the engine updates the commander', async () => {
  const view = mountDialog(createDialogPresentation)

  const state = (health: number) => ({
    mode: 'dialog',
    dialogKind: 'commander',
    windowToken: 4,
    dialogPresentation: {
      title: 'Commander',
      queryId: 1,
      choices: [{ label: 'Attack', inspectable: true, skillId: 0 }],
      unit: { name: 'Paladin', health, speed: 6 },
      commanderTree: { abilities: [], skills: [], masterRank: 4, maxRank: 5 },
    },
  })

  const screen: DialogScreen = within(view.root)

  const tree = () =>
    screen.getByRole('region', { name: 'Commander specialization tree' })

  view.dialog.update(state(30))
  await userEvent.click(
    screen.getByRole('button', { name: 'Specialization tree', exact: true }),
  )

  const drawn = tree()

  drawn.scrollTop = 40
  view.dialog.update(state(31))

  expect(tree()).not.toBe(drawn)
  expect(tree().scrollTop).toBe(40)
})

it('shows the description of the skill that the player chooses', async () => {
  const view = mountDialog(createDialogPresentation)

  const skill = (label: string, skillId: number) => ({
    label,
    description: `More ${label}`,
    inspectable: true,
    skillId,
  })

  view.dialog.update({
    mode: 'dialog',
    dialogKind: 'commander',
    windowToken: 4,
    dialogPresentation: {
      title: 'Commander',
      queryId: 1,
      choices: [skill('Attack', 0), skill('Defense', 1)],
    },
  })

  const screen: DialogScreen = within(view.root)

  expect(screen.getByText('More Attack')).toBeTruthy()

  await chooseOption(await materialField('Commander skill'), 'Defense')

  expect(await screen.findByText('More Defense')).toBeTruthy()
  expect(screen.queryByText('More Attack')).toBeNull()
})
