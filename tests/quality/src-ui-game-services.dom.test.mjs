import React, { act, createElement } from 'react'
import { expect, it, vi } from 'vitest'
import {
  KingdomRanking,
  MarketTradePanel,
  RuleOptionRow,
  SaveRecoveryPanel,
  StorageUsage,
} from '../../src/ui/game/services.jsx'
import {
  chooseMuiSelectOption,
  clickButtonMatching,
  iconURL,
  renderInGameTheme,
  setInputValue,
} from './src-ui-fixtures.mjs'

it('handles MarketTradePanel resource selects, quantity, cancel and confirm', async () => {
  const onChange = vi.fn()
  const onTrade = vi.fn()
  const host = await renderInGameTheme(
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
  const combos = host.querySelectorAll('[role="combobox"]')
  await chooseMuiSelectOption(combos[0], 'Ore')
  await chooseMuiSelectOption(combos[1], 'Ore')
  await setInputValue(host.querySelector('input[type="number"]'), '3')
  await clickButtonMatching(host, 'Exchange')
  await clickButtonMatching(document.querySelector('[role="dialog"]'), 'Back')
  await clickButtonMatching(host, 'Exchange')
  await clickButtonMatching(
    document.querySelector('[role="dialog"]'),
    'Exchange',
  )
  expect(onChange).toHaveBeenCalledWith({
    give: 'ore',
    receive: 'gold',
    amount: 2,
  })
  expect(onChange).toHaveBeenCalledWith({
    give: 'wood',
    receive: 'ore',
    amount: 2,
  })
  expect(onTrade).toHaveBeenCalledTimes(1)
})

it('handles KingdomRanking, StorageUsage and RuleOptionRow', async () => {
  const onChange = vi.fn()
  const onMetric = vi.fn()
  const host = await renderInGameTheme(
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
  await clickButtonMatching(
    host.querySelector('[data-game-component="ranking"]'),
    'Army',
  )
  await act(async () => {
    host
      .querySelector('[data-game-component="rules"] input[type="checkbox"]')
      .click()
  })
  expect(onMetric).toHaveBeenCalledWith('army')
  expect(onChange).toHaveBeenCalledWith(true)
})

it('handles SaveRecoveryPanel actions, empty/filled import and delete cancel/confirm', async () => {
  const onResume = vi.fn()
  const onExport = vi.fn()
  const onDelete = vi.fn()
  const onImport = vi.fn()
  const host = await renderInGameTheme(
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
  const savePanel = host.querySelector('[data-game-component="save"]')
  await clickButtonMatching(savePanel, 'Resume')
  await clickButtonMatching(savePanel, 'Export')
  await clickButtonMatching(savePanel, 'Delete')
  await clickButtonMatching(document.querySelector('[role="dialog"]'), 'Back')
  await clickButtonMatching(savePanel, 'Delete')
  const confirmDelete = [
    ...document.querySelector('[role="dialog"]').querySelectorAll('button'),
  ].find((button) => button.textContent.includes('Delete'))
  await act(async () => confirmDelete.click())
  await act(async () => confirmDelete.click())
  expect(onDelete).toHaveBeenCalledTimes(1)
  const fileInput = savePanel.querySelector('input[type="file"]')
  Object.defineProperty(fileInput, 'files', { value: [], configurable: true })
  await act(async () => {
    fileInput.dispatchEvent(new Event('change', { bubbles: true }))
  })
  Object.defineProperty(fileInput, 'files', {
    value: [new File(['data'], 'save.vcgm')],
    configurable: true,
  })
  await act(async () => {
    fileInput.dispatchEvent(new Event('change', { bubbles: true }))
  })
  expect(onResume).toHaveBeenCalledWith('s1')
  expect(onExport).toHaveBeenCalledWith('s1')
  expect(onDelete).toHaveBeenCalledWith('s1')
  expect(onImport).toHaveBeenCalledTimes(1)
})
