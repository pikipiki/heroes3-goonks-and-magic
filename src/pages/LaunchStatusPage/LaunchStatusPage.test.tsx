import { render, screen } from '@testing-library/react'
import { beforeEach, expect, it, vi } from 'vitest'
import { orderCodes } from '../../browser/engine/order-codes.mjs'
import { createStateStore } from '../../browser/engine/state-store.mjs'
import { localeSession } from '../../browser/locale-state.mjs'
import { LaunchStatusPage } from './LaunchStatusPage'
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

it('shows that the engine is opening the game options', () => {
  const state = createStateStore(OPENING)

  render(<LaunchStatusPage services={{ state, send: vi.fn(), actions }} />)

  expect(
    screen.getByRole('progressbar', { name: 'Opening game options' }),
  ).toBeInTheDocument()
})
