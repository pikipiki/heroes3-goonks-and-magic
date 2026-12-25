import { render, screen } from '@testing-library/react'
import { beforeEach, expect, it, vi } from 'vitest'
import { createStateStore } from '../../browser/engine/state-store.mjs'
import { localeSession } from '../../browser/locale-state.mjs'
import { CampaignCataloguePage } from './CampaignCataloguePage'

beforeEach(() => {
  localeSession.language = 'en'
})

it('shows the campaigns that the engine describes', () => {
  const state = createStateStore({ campaigns: [{ index: 4, name: 'Gelu' }] })

  render(<CampaignCataloguePage services={{ state, send: vi.fn() }} />)

  expect(screen.getByRole('heading', { name: 'Campaigns' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Gelu' })).toBeInTheDocument()
})
