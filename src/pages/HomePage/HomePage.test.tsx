import { render, screen } from '@testing-library/react'
import { beforeEach, expect, it, vi } from 'vitest'
import { orderCodes } from '../../browser/engine/order-codes.mjs'
import { createStateStore } from '../../browser/engine/state-store.mjs'
import { localeSession } from '../../browser/locale-state.mjs'
import { HomePage } from './HomePage'
import type { HomeState } from '../../browser/home-screen.types.mjs'

const actions = { openHostedMatch: vi.fn(), restart: vi.fn() }

const OPENING: HomeState = {
  connecting: false,
  launch: { action: orderCodes.openCampaigns, at: 0, failed: false },
  online: { device: false, hosted: false },
}

beforeEach(() => {
  localeSession.language = 'en'
})

it('shows the choice that the engine is opening', () => {
  const state = createStateStore(OPENING)

  render(<HomePage services={{ state, send: vi.fn(), actions }} />)

  expect(screen.getByRole('button', { busy: true })).toHaveTextContent(
    'Campaign mode',
  )
})
