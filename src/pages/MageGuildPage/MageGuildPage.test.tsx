import { act, render, screen, within } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'
import { orderCodes } from '../../browser/engine/order-codes.mjs'
import { createStateStore } from '../../browser/engine/state-store.mjs'
import { localeSession } from '../../browser/locale-state.mjs'
import { MageGuildPage } from './MageGuildPage'
import type { StateStore } from '../../browser/engine/state-store.types.mjs'
import type { MageGuildScreenState } from '../../browser/mage-guild.mjs'

const ARROW = {
  id: 15,
  name: 'Magic Arrow',
  description: 'Deals damage',
  level: 1,
  x: 1,
  y: 2,
}

const HASTE = { id: 53, name: 'Haste', level: 1, x: 3, y: 4 }

const FIRST_LEVEL: MageGuildScreenState = {
  guild: { town: 1, levels: 2, built: 1, spells: [ARROW, HASTE] },
  level: 1,
  spellId: null,
  classic: false,
}

const send = vi.fn()
const restoreScene = vi.fn()
const attachScene = vi.fn(() => restoreScene)

const actions = {
  chooseLevel: vi.fn(),
  chooseSpell: vi.fn(),
  press: vi.fn(),
  toggleView: vi.fn(),
}

function pictureOf(): string {
  return './picture.png'
}

function show(
  extra: Partial<MageGuildScreenState> = {},
): StateStore<MageGuildScreenState> {
  const state = createStateStore({ ...FIRST_LEVEL, ...extra })

  render(
    <MageGuildPage
      services={{
        state,
        send,
        actions,
        pictures: { building: pictureOf, spell: pictureOf },
        attachScene,
      }}
    />,
  )

  return state
}

beforeEach(() => {
  localeSession.language = 'en'
  vi.clearAllMocks()
})

it('shows the first spell and closes the guild', async () => {
  const user = userEvent.setup()

  show()

  const header = screen.getByRole('banner')

  expect(
    within(header).getByRole('heading', { level: 2, name: 'Mage Guild' }),
  ).toBeInTheDocument()
  expect(within(header).getByAltText('')).toHaveAttribute(
    'src',
    './picture.png',
  )
  expect(
    screen.getByRole('region', { name: 'Spell level 1' }),
  ).toHaveTextContent('Deals damage')
  expect(
    screen.getByRole('heading', { name: 'Magic Arrow', level: 3 }),
  ).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Magic Arrow' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )

  await user.click(within(header).getByRole('button', { name: 'Close' }))

  expect(send).toHaveBeenCalledExactlyOnceWith(orderCodes.cancel)
})

it('chooses a spell and a level', async () => {
  const user = userEvent.setup()

  show()
  await user.click(screen.getByRole('button', { name: 'Haste' }))

  expect(actions.chooseSpell).toHaveBeenCalledExactlyOnceWith(HASTE.id)
  expect(screen.getByRole('button', { name: 'Haste' })).toHaveFocus()

  await user.click(screen.getByRole('combobox', { name: 'Spell level' }))
  await user.click(await screen.findByRole('option', { name: 'Level 2' }))

  expect(actions.chooseLevel).toHaveBeenCalledExactlyOnceWith(2)
})

it('opens the engine window of a spell without description', async () => {
  const user = userEvent.setup()

  show({ spellId: HASTE.id })
  await user.click(screen.getByRole('button', { name: 'View spell' }))

  expect(actions.press).toHaveBeenCalledExactlyOnceWith(HASTE)
})

it('researches the chosen spell', async () => {
  const user = userEvent.setup()

  show({ guild: { ...FIRST_LEVEL.guild, canResearch: true } })
  await user.click(screen.getByRole('button', { name: 'Research' }))

  expect(actions.press).toHaveBeenCalledExactlyOnceWith(ARROW)
})

it('opens every spell or explains an empty level', async () => {
  const user = userEvent.setup()
  const allSpells = { x: 7, y: 8 }
  const state = show({ guild: { ...FIRST_LEVEL.guild, allSpells } })

  await user.click(screen.getByRole('button', { name: 'All spells' }))

  expect(actions.press).toHaveBeenCalledExactlyOnceWith(allSpells)

  act(() => state.publish({ ...FIRST_LEVEL, level: 2 }))

  expect(
    screen.getByText('Build this guild level to discover its spells.'),
  ).toBeInTheDocument()
})

it('hosts the native scene in the classic view only', async () => {
  const user = userEvent.setup()
  const state = show()
  const toggle = screen.getByRole('button', { name: 'Classic view' })

  await user.click(toggle)

  expect(actions.toggleView).toHaveBeenCalledOnce()
  expect(toggle).toHaveFocus()

  act(() => state.publish({ ...FIRST_LEVEL, classic: true }))

  expect(attachScene).toHaveBeenCalledOnce()
  expect(toggle).toHaveTextContent('Mobile view')
  expect(screen.queryByRole('combobox')).not.toBeInTheDocument()

  act(() => state.publish({ ...FIRST_LEVEL, spellId: HASTE.id, classic: true }))

  expect(attachScene).toHaveBeenCalledOnce()

  act(() => state.publish(FIRST_LEVEL))

  expect(restoreScene).toHaveBeenCalledOnce()
})
