import '@testing-library/jest-dom/vitest'
import { screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { showOnlineScenarioRows } from '../../src/pages/OnlineScenarios/mountOnlineScenarios'
import { disposeMaterialRoot } from '../../src/ui/runtime.mjs'

const catalogue = document.createElement('main')

beforeEach(() => {
  document.body.replaceChildren(catalogue)
})

afterEach(() => {
  disposeMaterialRoot(catalogue, false)
})

it('mounts the selected scenario and forwards its preview', () => {
  const preview = vi.fn()

  showOnlineScenarioRows(
    catalogue,
    [
      {
        identifier: 15,
        name: 'Dragon Pass',
        details: 'Two players',
        selected: true,
        disabled: false,
        previewPath: 'MAP.VMAP',
        previewSelected: true,
      },
      {
        identifier: 16,
        name: 'The Outpost',
        details: '',
        selected: false,
        disabled: true,
        previewPath: undefined,
        previewSelected: false,
      },
    ],
    preview,
  )

  expect(screen.getByRole('button', { name: /Dragon Pass/u })).toHaveAttribute(
    'data-room-id',
    '15',
  )
  expect(screen.getByRole('button', { name: 'The Outpost' })).toBeDisabled()
  expect(preview).toHaveBeenCalledWith(screen.getByAltText(''), 'MAP.VMAP')
})
