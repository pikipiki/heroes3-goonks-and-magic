import { render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'
import { createStateStore } from '../../browser/engine/state-store.mjs'
import { localeSession } from '../../browser/locale-state.mjs'
import { MithrilPage } from './MithrilPage'
import type {
  MithrilOffer,
  MithrilState,
} from '../../browser/engine/mithril-schema.mjs'
import type {
  MithrilActions,
  MithrilSession,
} from '../../browser/mithril-enhancements.mjs'

const town: MithrilOffer = {
  id: 7,
  name: 'Castle',
  kind: 8,
  choice: 0,
  cost: 3,
  available: true,
  active: false,
  protection: false,
  days: 0,
  x: 8,
  y: 9,
}

const information = {
  total: 'You have 12 Mithril',
  title: 'Price table',
  help: 'Prices depend on the site.',
  prices: ['Mine: 1', 'Town: 3'],
}

function openPage(
  panel: MithrilState,
  changes: Partial<MithrilSession> = {},
): MithrilActions {
  const actions = {
    togglePrices: vi.fn(),
    selectTerrain: vi.fn(),
    purchase: vi.fn(),
    close: vi.fn(),
  }
  const state = createStateStore<MithrilSession>({
    panel,
    pending: false,
    pricesOpen: false,
    selectedTerrains: {},
    ...changes,
  })

  render(<MithrilPage services={{ state, actions }} />)

  return actions
}

beforeEach(() => {
  localeSession.language = 'en'
})

it('chooses a terrain, buys it and closes the panel', async () => {
  const user = userEvent.setup()
  const actions = openPage({
    turn: true,
    mithrilEnabled: true,
    mithril: {
      revision: 1,
      amount: 12,
      offers: [town, { ...town, choice: 2, cost: 5 }],
    },
  })

  await user.click(screen.getByRole('button', { name: 'Enhance · 3 Mithril' }))
  await user.click(screen.getByRole('combobox', { name: 'Siege terrain' }))
  await user.click(
    await screen.findByRole('option', { name: 'Evil Fog · 5 Mithril' }),
  )
  await user.click(screen.getByRole('button', { name: 'Close' }))

  expect(screen.getByText('12 Mithril')).toBeInTheDocument()
  expect(actions.purchase).toHaveBeenCalledWith(town)
  expect(actions.selectTerrain).toHaveBeenCalledWith(town.id, 2)
  expect(actions.close).toHaveBeenCalledOnce()
})

it('hides the prices until the player asks for them', async () => {
  const user = userEvent.setup()
  const { togglePrices } = openPage({
    mithril: { revision: 1, amount: 12, information },
  })
  const toggle = screen.getByRole('button', { name: 'Price table' })

  await user.click(toggle)

  expect(togglePrices).toHaveBeenCalledOnce()
  expect(toggle).toHaveAttribute('aria-expanded', 'false')
  expect(screen.queryByRole('list')).not.toBeInTheDocument()
})

it('lists the prices', () => {
  openPage(
    { mithril: { revision: 1, amount: 12, information } },
    { pricesOpen: true },
  )

  expect(screen.getAllByRole('listitem')).toHaveLength(2)
  expect(screen.getByRole('heading', { name: 'Price table' })).toBeVisible()
})

it('explains why no site is listed', () => {
  openPage({
    mithrilEnabled: true,
    mithril: { revision: 1, amount: 0, information: { total: '0 Mithril' } },
  })

  expect(
    screen.getByText(/^No eligible site is accessible/u),
  ).toBeInTheDocument()
})

it('shows an improved site without a purchase', () => {
  openPage({
    turn: true,
    mithrilEnabled: true,
    mithril: {
      revision: 1,
      amount: 12,
      offers: [{ ...town, kind: 0, active: true, days: 5 }],
    },
  })

  expect(screen.getByText('5 days remaining')).toBeInTheDocument()
  expect(
    screen.queryByRole('button', { name: /^Enhance/u }),
  ).not.toBeInTheDocument()
})
