import React, { createElement } from 'react'
import { screen, waitFor, within } from 'storybook/test'
import { expect, it, vi } from 'vitest'
import {
  KingdomRanking,
  MarketTradePanel,
  RuleOptionRow,
  SaveRecoveryPanel,
  StorageUsage,
} from '../../src/components/game/services.mts'
import { clearFilePick } from './browser-signal-fixtures.mts'
import { inReact, reactPlayer } from './react-player-fixtures.mts'
import { iconURL, renderInGameTheme } from './src-ui-fixtures.mts'

const button: (name: string) => HTMLElement = (name) =>
  screen.getByRole('button', { name })

const answer: (
  user: ReturnType<typeof reactPlayer>,
  name: string,
) => Promise<void> = async (user, name) => {
  const dialog = screen.getByRole('dialog')

  await user.click(within(dialog).getByRole('button', { name }))
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
}

it('handles MarketTradePanel resource selects, quantity, cancel and confirm', async () => {
  const onChange = vi.fn()
  const onTrade = vi.fn()

  await renderInGameTheme(
    createElement(MarketTradePanel, {
      resources: [
        { id: 'wood', name: 'Wood', balance: 20 },
        { id: 'ore', name: 'Ore', balance: 15 },
        { id: 'gold', name: 'Gold', balance: 500 },
      ],
      value: { give: 'wood', receive: 'gold', amount: 2 },
      onChange,
      quote: {
        giveCost: { wood: 2 },
        receiveCost: { gold: 200 },
        canTrade: true,
        reason: 'Best rate',
      },
      iconURL,
      max: 5,
      onTrade,
    }),
  )

  const user = reactPlayer()

  const choose: (field: string, option: string) => Promise<void> = async (
    field,
    option,
  ) => {
    await user.click(screen.getByRole('combobox', { name: field }))
    await user.click(screen.getByRole('option', { name: option }))
  }

  await choose('You give', 'Ore · 15')
  await choose('You receive', 'Ore · 15')

  const amount = screen.getByRole('spinbutton')

  await user.tripleClick(amount)
  await user.paste('3')
  await user.click(button('Exchange'))
  await answer(user, 'Back')

  expect(onTrade).not.toHaveBeenCalled()

  await user.click(button('Exchange'))
  await answer(user, 'Exchange')

  expect(onChange.mock.calls).toEqual([
    [{ give: 'ore', receive: 'gold', amount: 2 }],
    [{ give: 'wood', receive: 'ore', amount: 2 }],
    [{ give: 'wood', receive: 'gold', amount: 3 }],
  ])
  expect(onTrade).toHaveBeenCalledTimes(1)
})

it('handles KingdomRanking, StorageUsage and RuleOptionRow', async () => {
  const onChange = vi.fn()
  const onMetric = vi.fn()

  await renderInGameTheme(
    createElement(React.Fragment, null, [
      createElement(KingdomRanking, {
        key: 'kr1',
        players: [{ id: 'p1', name: 'Red', flag: '/f.png' }],
        metrics: [
          {
            id: 'gold',
            name: 'Gold',
            entries: [
              { playerId: 'p1', rank: 1, value: 500, known: true },
              { playerId: 'p2', rank: 2, value: 0, known: false },
            ],
          },
          { id: 'army', name: 'Army', entries: [] },
        ],
        selectedMetric: 'missing',
        onMetric,
        selectedPlayer: 'p1',
        onPlayer: vi.fn(),
        details: [
          { id: 'd1', label: 'Towns', value: 2, known: true },
          { id: 'd2', label: 'Heroes', value: 0, known: false },
        ],
      }),
      createElement(KingdomRanking, {
        key: 'kr2',
        players: [],
        metrics: [],
        selectedPlayer: '',
      }),
      createElement(StorageUsage, {
        key: 'su1',
        used: 1024 * 1024,
        total: 10 * 1024 * 1024,
        downloadProgress: 50,
        offlineReady: true,
        onDownload: vi.fn(),
        onRepair: vi.fn(),
        error: 'Quota',
      }),
      createElement(StorageUsage, {
        key: 'su2',
        used: 0,
        total: 0,
        offlineReady: false,
      }),
      createElement(RuleOptionRow, {
        key: 'ro1',
        label: 'Fast combat',
        description: 'Desc',
        checked: false,
        onChange,
        reason: 'Locked',
      }),
      createElement(RuleOptionRow, {
        key: 'ro2',
        label: 'Difficulty',
        description: 'Level',
        value: 'hard',
        options: [{ value: 'hard', label: 'Hard' }],
        onChange,
      }),
    ]),
  )

  const user = reactPlayer()

  await user.click(screen.getByRole('tab', { name: 'Army' }))
  await user.click(screen.getByRole('checkbox', { name: 'Fast combat' }))

  expect(onMetric).toHaveBeenCalledExactlyOnceWith('army')
  expect(onChange).toHaveBeenCalledExactlyOnceWith(true)
})

it('handles SaveRecoveryPanel actions, empty/filled import and delete cancel/confirm', async () => {
  const onResume = vi.fn()
  const onExport = vi.fn()
  const onDelete = vi.fn()
  const onImport = vi.fn()

  await renderInGameTheme(
    createElement(React.Fragment, null, [
      createElement(SaveRecoveryPanel, {
        key: 'sr1',
        saves: [
          {
            id: 's1',
            name: 'Auto 1',
            description: 'Day 2',
            dateLabel: 'Today',
          },
        ],
        onResume,
        onExport,
        onDelete,
        onImport,
        error: 'Warning',
      }),
      createElement(SaveRecoveryPanel, { key: 'sr2', saves: [] }),
    ]),
  )

  const user = reactPlayer()

  await user.click(button('Resume'))
  await user.click(button('Export'))
  await user.click(button('Delete'))
  await answer(user, 'Back')

  expect(onDelete).not.toHaveBeenCalled()

  await user.click(button('Delete'))
  await user.dblClick(
    within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete' }),
  )

  expect(onDelete).toHaveBeenCalledTimes(1)

  const fileInput = screen.getByLabelText('Import a save')

  inReact(clearFilePick, fileInput)

  expect(onImport).not.toHaveBeenCalled()

  const save = new File(['data'], 'save.vcgm')

  await user.upload(fileInput, save)

  expect(onResume).toHaveBeenCalledWith('s1')
  expect(onExport).toHaveBeenCalledWith('s1')
  expect(onDelete).toHaveBeenCalledWith('s1')
  expect(onImport).toHaveBeenCalledExactlyOnceWith(save)
})
