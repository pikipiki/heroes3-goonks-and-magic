import { required as need } from '../../src/browser/required-value.mts'
import React, { createElement } from 'react'
import { screen, waitFor, within } from 'storybook/test'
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
} from '../../src/components/game/setup-hero.mts'
import { reactPlayer } from './react-player-fixtures.mts'
import { iconURL, renderInGameTheme } from './src-ui-fixtures.mts'

const namedButton: (
  area: HTMLElement | null | undefined,
  name: string | RegExp,
) => HTMLElement = (area, name) =>
  within(need(area, 'button group')).getByRole('button', { name })

const component: (heading: string) => HTMLElement | null = (heading) =>
  screen
    .getByRole('heading', { name: heading })
    .closest<HTMLElement>('[data-game-component]')

it('renders KingdomChrome, SearchFilterBar, ScenarioCard and HeroIdentityCard', async () => {
  const onQuery = vi.fn()
  const onSelect = vi.fn()

  await renderInGameTheme(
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

  const user = reactPlayer()
  const search = screen.getByRole('textbox', { name: 'Search' })

  await user.tripleClick(search)
  await user.paste('dragon')
  await user.click(screen.getByRole('button', { name: /Realm/u }))

  expect(onQuery).toHaveBeenCalledExactlyOnceWith('dragon')
  expect(onSelect).toHaveBeenCalledExactlyOnceWith('map1')
})

it('handles PlayerSetup faction, team and control changes', async () => {
  const onChange = vi.fn()

  await renderInGameTheme(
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

  const user = reactPlayer()

  for (const [field, option] of [
    ['Faction · Red', 'Tower'],
    ['Team · Red', 'Team 2'],
    ['Control · Red', 'Computer'],
  ] satisfies [string, string][]) {
    await user.click(screen.getByRole('combobox', { name: field }))
    await user.click(screen.getByRole('option', { name: option }))
  }

  expect(onChange.mock.calls).toEqual([
    ['p1', { faction: 'tower' }],
    ['p1', { team: '2' }],
    ['p1', { control: 'ai' }],
  ])
})

it('handles ArmyGrid upgrade cancel/confirm, InventoryGrid and TransferPanel modes', async () => {
  const onSelect = vi.fn()
  const onUpgrade = vi.fn()
  const onTransfer = vi.fn()
  const onSplit = vi.fn()

  await renderInGameTheme(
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

  const user = reactPlayer()
  const army = component('Army')

  await user.click(namedButton(army, 'Pikeman · 1'))

  const [inventory] = screen.getAllByRole('group', { name: 'Inventory' })

  await user.click(namedButton(inventory, /Empty/u))
  await user.click(screen.getByRole('button', { name: 'Imp · 1' }))
  await user.click(screen.getByRole('button', { name: /Ring/u }))
  await user.click(
    need(screen.getAllByRole('checkbox', { name: 'Split the troop' })[0], '☑'),
  )
  await user.click(
    need(screen.getAllByRole('button', { name: 'Transfer' })[0], 'Transfer'),
  )

  for (const answer of ['Back', 'Confirm']) {
    await user.click(namedButton(army, 'Upgrade all'))
    await user.click(namedButton(screen.getByRole('dialog'), answer))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())

    expect(onUpgrade).toHaveBeenCalledTimes(answer === 'Confirm' ? 1 : 0)
  }

  expect(onSelect.mock.calls).toEqual([
    [0],
    [1],
    [{ side: 'left', index: 0 }],
    [{ side: 'left', index: 1 }],
  ])
  expect(onUpgrade).toHaveBeenCalledTimes(1)
  expect(onTransfer).toHaveBeenCalledTimes(1)
  expect(onSplit).toHaveBeenCalledWith(true)
})

it('renders read-only TransferPanel in army and inventory modes without onSelect', async () => {
  await renderInGameTheme(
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

  const troops = screen.getAllByRole<HTMLButtonElement>('button', {
    name: /^Empty · \d$/u,
  })

  expect(troops.map((troop) => troop.disabled)).toEqual(Array(14).fill(true))
  expect(screen.getAllByRole('group', { name: 'Inventory' })).toHaveLength(2)
  expect(
    screen
      .getAllByRole<HTMLButtonElement>('button', { name: 'Transfer' })
      .map((transfer) => transfer.disabled),
  ).toEqual([true, true])
})
