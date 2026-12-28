import '@testing-library/jest-dom/vitest'
import { screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import {
  showOnlineInviteCandidates,
  showOnlineInviteSearch,
  showOnlineMatchBody,
  showOnlineMatchFooter,
  showOnlineRoomAction,
  showOnlineRoomEntry,
  showOnlineScenarioSearch,
} from '../../src/pages/OnlineRooms/mountOnlineRooms'
import { showOnlineScenarioRows } from '../../src/pages/OnlineScenarios/mountOnlineScenarios'
import { disposeMaterialRoot } from '../../src/providers/material/runtime.mjs'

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

it('mounts a room preview and its confirmation through the shared entry points', () => {
  showOnlineRoomEntry(catalogue, {
    sections: [],
    preview: {
      heading: 'The Outpost',
      summary: 'Sylvia · 2/4',
      status: 'Ready to join.',
    },
  })

  expect(screen.getByRole('heading', { name: 'The Outpost' })).toBeVisible()
  expect(screen.getByRole('status')).toHaveTextContent('Ready to join.')

  showOnlineRoomAction(catalogue, {
    label: 'Join room',
    action: 'join',
    disabled: true,
  })

  expect(screen.getByRole('button', { name: 'Join room' })).toBeDisabled()
  expect(screen.queryByRole('status')).not.toBeInTheDocument()
})

it('mounts the invitation search and candidate commands', () => {
  showOnlineInviteSearch(catalogue, 'Find a player')

  expect(
    screen.getByRole('searchbox', { name: 'Find a player' }),
  ).toHaveAttribute('data-online-player-search')

  showOnlineInviteCandidates(catalogue, {
    candidates: [
      { name: 'Aria', label: 'Aria', identifier: 'aria', disabled: false },
    ],
  })

  expect(screen.getByRole('button', { name: 'Aria' })).toHaveAttribute(
    'data-room-action',
    'send-invite',
  )
})

it('mounts a scenario search for the native catalogue controller', () => {
  showOnlineScenarioSearch(catalogue, 'Search maps')

  expect(
    screen.getByRole('searchbox', { name: 'Search maps' }),
  ).toHaveAttribute('data-online-scenario-search')
})

it('mounts the match roster and start action through their presentation entry points', () => {
  showOnlineMatchBody(catalogue, {
    heading: 'Players in the room · 2/4',
    names: ['Aria', 'Bram'],
  })

  expect(
    screen.getByRole('heading', { name: 'Players in the room · 2/4' }),
  ).toBeVisible()
  expect(screen.getAllByRole('listitem')).toHaveLength(2)

  showOnlineMatchFooter(catalogue, {
    kind: 'start',
    label: 'Start game',
    disabled: false,
  })

  expect(screen.getByRole('button', { name: 'Start game' })).toHaveAttribute(
    'data-room-action',
    'start',
  )
})
