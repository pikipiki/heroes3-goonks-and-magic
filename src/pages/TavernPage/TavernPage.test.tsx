import { act, render, screen, within } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'
import { orderCodes } from '../../browser/engine/order-codes.mjs'
import { createStateStore } from '../../browser/engine/state-store.mjs'
import { localeSession } from '../../browser/locale-state.mjs'
import { TavernPage } from './TavernPage'
import type { StateStore } from '../../browser/engine/state-store.types.mjs'
import type { TavernState } from '../../browser/engine/tavern-schema.mjs'

const GUILD_AREA = { x: 10, y: 20, w: 30, h: 10 }
const INVITE_AREA = { x: 100, y: 200, w: 40, h: 20 }

const OPEN_TAVERN: TavernState = {
  turn: true,
  tavern: { cost: 2500, canRecruit: true },
  tavernHeroes: {
    0: { id: 12, name: 'Orrin', className: 'Knight', level: 3 },
    1: { id: 14, name: 'Solmyr', className: 'Wizard', level: 1 },
  },
}

const send = vi.fn()
const pressScene = vi.fn()

function show(tavern: TavernState = OPEN_TAVERN): StateStore<TavernState> {
  const state = createStateStore(tavern)

  render(<TavernPage services={{ state, send, pressScene }} />)

  return state
}

beforeEach(() => {
  localeSession.language = 'en'
  vi.clearAllMocks()
})

it('shows the heroes for hire and sends the orders', async () => {
  const user = userEvent.setup()

  show()

  const [knight] = screen.getAllByRole('article')

  expect(screen.getByRole('heading', { name: 'Tavern' })).toBeInTheDocument()
  expect(screen.getByText('2,500 gold per hero')).toBeInTheDocument()
  expect(knight).toHaveTextContent('Knight · Lv. 3')
  expect(screen.queryByRole('status')).not.toBeInTheDocument()
  expect(screen.queryByRole('contentinfo')).not.toBeInTheDocument()

  await user.click(screen.getByRole('button', { name: 'Equipment of Solmyr' }))

  expect(send).toHaveBeenLastCalledWith(orderCodes.inspectTavernHero, 1)

  await user.click(screen.getByRole('button', { name: 'Recruit Orrin' }))

  expect(send).toHaveBeenLastCalledWith(orderCodes.recruitHero, 0, 12)

  await user.click(screen.getByRole('button', { name: 'Close' }))

  expect(send).toHaveBeenLastCalledWith(orderCodes.closeTavern)
})

it('opens the thieves guild and the invitation in the native scene', async () => {
  const user = userEvent.setup()

  show({
    ...OPEN_TAVERN,
    tavern: {
      cost: 2500,
      canRecruit: true,
      thievesGuild: GUILD_AREA,
      invite: INVITE_AREA,
    },
  })

  await user.click(screen.getByRole('button', { name: 'Thieves’ Guild' }))

  expect(pressScene).toHaveBeenLastCalledWith(GUILD_AREA)

  await user.click(screen.getByRole('button', { name: 'Invite a hero' }))

  expect(pressScene).toHaveBeenLastCalledWith(INVITE_AREA)
})

it('keeps the rumor open when the turn ends', async () => {
  const user = userEvent.setup()
  const tavern = { cost: 2500, canRecruit: true, rumor: 'Gold near the lake' }
  const state = show({ ...OPEN_TAVERN, tavern })

  await user.click(screen.getByRole('button', { name: 'Rumor' }))

  expect(await screen.findByText('Gold near the lake')).toBeVisible()

  act(() => {
    state.publish({ ...OPEN_TAVERN, tavern, turn: false })
  })

  const extras = screen.getByRole('contentinfo')

  expect(within(extras).getByRole('status')).toHaveTextContent(
    'You can recruit on your turn.',
  )
  expect(screen.getByRole('button', { name: 'Rumor' })).toHaveAttribute(
    'aria-expanded',
    'true',
  )
  expect(screen.getByRole('button', { name: 'Recruit Orrin' })).toBeDisabled()
})

it('tells when nobody waits in the tavern', () => {
  show({ turn: true })

  expect(screen.getByText('No heroes available for hire.')).toBeInTheDocument()
  expect(screen.queryByText(/gold per hero/u)).not.toBeInTheDocument()
})
