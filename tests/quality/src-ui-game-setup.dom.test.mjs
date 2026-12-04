import React, { act, createElement } from 'react'
import { expect, it, vi } from 'vitest'
import {
  ArmyGrid,
  HeroIdentityCard,
  InventoryGrid,
  KingdomChrome,
  PlayerSetup,
  ScenarioCard,
  SearchFilterBar,
  TransferPanel,
} from '../../src/ui/game/setup-hero.jsx'
import {
  chooseMuiSelectOption,
  clickButtonMatching,
  iconURL,
  renderInGameTheme,
  setInputValue,
} from './src-ui-fixtures.mjs'

it('renders KingdomChrome, SearchFilterBar, ScenarioCard and HeroIdentityCard', async () => {
  const onQuery = vi.fn()
  const onSelect = vi.fn()
  const host = await renderInGameTheme(
    createElement(React.Fragment, null, [
      createElement(KingdomChrome, {
        key: 'kc',
        resources: { gold: 500 },
        iconURL,
        date: 'Month 1',
        recruitLabel: '10 recruits',
        onRecruits: vi.fn(),
      }),
      createElement(SearchFilterBar, {
        key: 'sf',
        query: 'arc',
        onQuery,
        filters: [
          {
            id: 'size',
            label: 'Size',
            value: 'L',
            options: [{ value: 'L', label: 'Large' }],
            onChange: vi.fn(),
          },
        ],
        count: 2,
        onReset: vi.fn(),
      }),
      createElement(ScenarioCard, {
        key: 'sc',
        scenario: {
          id: 'map1',
          name: 'Realm',
          size: 'L',
          players: 4,
          description: 'Desc',
          faction: 'Castle',
          preview: '/map.png',
        },
        selected: true,
        onSelect,
      }),
      createElement(HeroIdentityCard, {
        key: 'hi',
        hero: {
          name: 'Orrin',
          className: 'Knight',
          level: 5,
          specialty: 'Archery',
          stats: [{ label: 'ATK', value: 4 }],
          mana: 10,
          maxMana: 20,
          experience: 1200,
          experienceProgress: 40,
        },
      }),
    ]),
  )
  await setInputValue(
    host.querySelector('[data-game-component="search"] input'),
    'dragon',
  )
  await act(async () => {
    host.querySelector('[data-game-component="scenario"] button').click()
  })
  expect(onQuery).toHaveBeenCalledWith('dragon')
  expect(onSelect).toHaveBeenCalledWith('map1')
})

it('handles PlayerSetup faction, team and control changes', async () => {
  const onChange = vi.fn()
  const host = await renderInGameTheme(
    createElement(PlayerSetup, {
      players: [
        {
          id: 'p1',
          name: 'Red',
          color: '#f00',
          ready: true,
          faction: 'castle',
          team: '1',
          control: 'human',
        },
        {
          id: 'p2',
          name: 'Blue',
          color: '#00f',
          ready: false,
          faction: 'castle',
          team: '1',
          control: 'ai',
        },
      ],
      factions: [
        { value: 'castle', label: 'Castle' },
        { value: 'tower', label: 'Tower' },
      ],
      teams: [
        { value: '1', label: 'Team 1' },
        { value: '2', label: 'Team 2' },
      ],
      onChange,
    }),
  )
  const combos = host.querySelectorAll('[role="combobox"]')
  await chooseMuiSelectOption(combos[0], 'Tower')
  await chooseMuiSelectOption(combos[1], 'Team 2')
  await chooseMuiSelectOption(combos[2], 'Computer')
  expect(onChange).toHaveBeenCalledWith('p1', { faction: 'tower' })
  expect(onChange).toHaveBeenCalledWith('p1', { team: '2' })
  expect(onChange).toHaveBeenCalledWith('p1', { control: 'ai' })
})

it('handles ArmyGrid upgrade cancel/confirm, InventoryGrid and TransferPanel modes', async () => {
  const onSelect = vi.fn()
  const onUpgrade = vi.fn()
  const onTransfer = vi.fn()
  const onSplit = vi.fn()
  const host = await renderInGameTheme(
    createElement(React.Fragment, null, [
      createElement(ArmyGrid, {
        key: 'ag',
        title: 'Army',
        slots: [{ name: 'Pikeman', count: 12, image: '/p.png' }],
        selected: 0,
        onSelect,
        onUpgrade,
        upgradeReason: 'All ready',
      }),
      createElement(InventoryGrid, {
        key: 'ig1',
        slots: [{ id: 'helm', name: 'Helm', slotName: 'Head' }, {}],
        selected: 'helm',
        onSelect,
      }),
      createElement(InventoryGrid, { key: 'ig2', slots: [] }),
      createElement(TransferPanel, {
        key: 'tp1',
        left: { name: 'Left', slots: [{ name: 'Imp', count: 5 }] },
        right: { name: 'Right', slots: [] },
        selected: { side: 'left', index: 0, count: 5 },
        quantity: 2,
        onQuantity: vi.fn(),
        onSelect,
        onTransfer,
        onTransferAll: vi.fn(),
        onSplit,
        canTransfer: true,
        reason: 'Ready',
      }),
      createElement(TransferPanel, {
        key: 'tp2',
        mode: 'inventory',
        left: { name: 'Bag A', slots: [{ id: 1, name: 'Ring' }] },
        right: { name: 'Bag B', slots: [{ id: 2, name: 'Boots' }] },
        selected: { side: 'right', index: 2 },
        quantity: 1,
        onQuantity: vi.fn(),
        onSelect,
      }),
    ]),
  )
  const transfers = host.querySelectorAll('[data-game-component="transfer"]')
  await act(async () => {
    host.querySelector('[data-game-component="army"] .gx-army-cell').click()
    host.querySelectorAll('[data-game-component="inventory"] button')[1].click()
    transfers[0].querySelector('.gx-army-cell').click()
    transfers[1]
      .querySelector('[data-game-component="inventory"] button')
      .click()
    transfers[0].querySelector('input[type="checkbox"]').click()
    transfers[0].querySelector('.MuiButton-contained').click()
  })
  const army = host.querySelector('[data-game-component="army"]')
  await clickButtonMatching(army, 'Upgrade all')
  await clickButtonMatching(document.querySelector('[role="dialog"]'), 'Back')
  await clickButtonMatching(army, 'Upgrade all')
  await clickButtonMatching(
    document.querySelector('[role="dialog"]'),
    'Confirm',
  )
  expect(onSelect).toHaveBeenCalledWith({ side: 'left', index: 0 })
  expect(onSelect).toHaveBeenCalledWith({ side: 'left', index: 1 })
  expect(onUpgrade).toHaveBeenCalledTimes(1)
  expect(onTransfer).toHaveBeenCalledTimes(1)
  expect(onSplit).toHaveBeenCalledWith(true)
})

it('renders read-only TransferPanel in army and inventory modes without onSelect', async () => {
  const host = await renderInGameTheme(
    createElement(React.Fragment, null, [
      createElement(TransferPanel, {
        key: 'tp3',
        left: { name: 'ReadOnly A', slots: [] },
        right: { name: 'ReadOnly B', slots: [] },
        quantity: 1,
      }),
      createElement(TransferPanel, {
        key: 'tp4',
        mode: 'inventory',
        left: { name: 'ReadOnly Bag A', slots: [] },
        right: { name: 'ReadOnly Bag B', slots: [] },
        quantity: 1,
      }),
    ]),
  )
  expect(
    host.querySelectorAll('[data-game-component="transfer"]'),
  ).toHaveLength(2)
})
