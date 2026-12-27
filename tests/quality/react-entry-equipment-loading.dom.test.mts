import { render, screen } from '@testing-library/react'
import { createElement } from 'react'
import { afterEach, expect, it, vi } from 'vitest'
import {
  disposeMaterialRoot,
  showAdventureLoadingMessage,
  showCommanderTree,
  showTroopEquipmentCurrent,
} from '../../src/main.tsx'

import type { CommanderTreeViewProps } from '../../src/components/hero/CommanderTreeView/CommanderTreeView.types'

let menu: HTMLElement

function mountEntryHost(label: string): void {
  render(createElement('main', { 'aria-label': label }))

  menu = screen.getByRole('main', { name: label })
}

afterEach(() => {
  disposeMaterialRoot(menu, false)
})

it('mounts the adventure loading and the current equipment through their entries', () => {
  const view = {
    name: 'Archer',
    stats: 'ATK 4',
    emptyInstruction: 'No item equipped.',
    equippedObject: undefined,
  }
  const store = {
    getSnapshot: vi.fn().mockReturnValue(view),
    subscribe: vi.fn().mockReturnValue(vi.fn()),
  }

  mountEntryHost('Adventure and equipment')
  showAdventureLoadingMessage(menu, { message: 'Loading the adventure' })

  expect(screen.getByText('Loading the adventure')).toBeTruthy()

  showTroopEquipmentCurrent(menu, { store })

  expect(screen.queryByText('Loading the adventure')).toBeNull()
  expect(screen.getByRole('heading', { name: 'Archer' })).toBeTruthy()
  expect(screen.getByText('No item equipped.')).toBeTruthy()
})

it('mounts the commander tree with or without a separate toolbar host', () => {
  const props: CommanderTreeViewProps = {
    toolbarHost: undefined,
    toolbar: {
      title: 'Specialization',
      filterLabel: 'Filter abilities',
      selected: 'all',
      summary: '0 learned',
      options: [{ value: 'all', label: 'All', artworkUrl: undefined }],
      onFilter: vi.fn(),
    },
    introduction: 'Choose a specialization',
    masteryTitle: 'Master skills',
    masteryOpen: false,
    skills: [],
    requirementsLabel: 'Master ranks required',
    abilities: [],
    expanded: [],
    onSelect: vi.fn(),
  }

  mountEntryHost('Commander and toolbar')
  showCommanderTree(menu, props)

  expect(screen.getByText('Choose a specialization')).toBeTruthy()

  render(createElement('aside', { 'aria-label': 'Toolbar host' }))

  const toolbarHost = screen.getByRole('complementary', {
    name: 'Toolbar host',
  })

  showCommanderTree(menu, { ...props, toolbarHost })

  expect(
    screen.getByRole('combobox', { name: 'Filter abilities' }),
  ).toBeTruthy()

  disposeMaterialRoot(toolbarHost, false)
})
