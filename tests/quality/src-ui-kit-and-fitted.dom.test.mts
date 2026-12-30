import { required } from '../../src/browser/required-value.mts'
import { screen, within } from 'storybook/test'
import React, { act, createElement } from 'react'
import { expect, it, vi } from 'vitest'
import { FittedText } from '../../src/components/game/FittedText/FittedText.js'
import {
  ActionDock,
  ArmySlot,
  ChoiceTile,
  ConfirmDialog,
  CreatureArt,
  EvolutionCard,
  HeroesAccordion,
  HeroesButton,
  HeroesClose,
  HeroesDataTable,
  HeroesPanel,
  PurchaseSummary,
  QuantityControl,
  ResourceCost,
  ResourceStrip,
  ScreenShell,
  StatGrid,
} from '../../src/components/game/heroes-kit.mts'
import { disposeRadar, renderRadar } from '../../src/utils/radar-runtime.mts'
import {
  Action,
  Cost,
  Empty,
  GameUIProvider,
  Heading,
  ItemCopy,
  Picture,
  SelectField,
  Status,
} from '../../src/components/game/shared.js'
import * as gameComponents from '../../src/components/game/game-components.mts'
import { signalWindow } from './browser-signal-fixtures.mts'
import {
  chooseMuiSelectOption,
  iconURL,
  renderInGameTheme,
  rerenderInGameTheme,
  setInputValue,
} from './src-ui-fixtures.mjs'

it('fits overflowing FittedText on ResizeObserver and window resize fallbacks', async () => {
  let observeCallback: () => void
  const disconnect = vi.fn()

  vi.stubGlobal(
    'ResizeObserver',
    class MockResizeObserver {
      constructor(callback: () => void) {
        observeCallback = callback
      }
      observe(): void {}
      disconnect(): void {
        disconnect()
      }
    },
  )

  const host = await renderInGameTheme(
    createElement(FittedText, { maxFont: 14, minFont: 8 }, 'Long Name'),
  )
  const span = within(host).getByText('Long Name')
  let width = 80

  Object.defineProperty(span, 'clientWidth', {
    get: () => width,
    configurable: true,
  })
  Object.defineProperty(span, 'scrollWidth', {
    get: () => 160,
    configurable: true,
  })
  await act(async () => {
    observeCallback()
    observeCallback()
    width = 60
    observeCallback()
  })
  vi.stubGlobal('ResizeObserver', undefined)

  const added = vi.spyOn(window, 'addEventListener')
  const removed = vi.spyOn(window, 'removeEventListener')

  await rerenderInGameTheme(
    createElement(FittedText, { maxFont: 12 }, 'Fallback Resize'),
  )

  expect(disconnect).toHaveBeenCalledTimes(1)

  const [, resizeListener] = required(
    added.mock.calls.find(([event]) => event === 'resize'),
    'resize listener',
  )

  await act(async () => {
    width = 50
    signalWindow('resize')
  })

  expect(host.textContent).toContain('Fallback Resize')

  await rerenderInGameTheme(createElement('span', null, 'Replacement'))

  expect(removed).toHaveBeenCalledWith('resize', resizeListener)
})

it('renders heroes-kit shell, panels, art, evolution, stats, tables and dialogs', async () => {
  const onClose = vi.fn()
  const onConfirm = vi.fn()
  const host = await renderInGameTheme(
    createElement(
      ScreenShell,
      {
        title: 'Castle',
        onClose,
        chrome: createElement(ResourceStrip, {
          resources: { wood: 10, gold: 1500 },
          iconURL,
          labels: { wood: 'Bois' },
        }),
        commands: createElement(HeroesAccordion, { title: 'Options' }, 'Body'),
        actions: createElement(ActionDock, null, [
          createElement(HeroesButton, { key: 'p', tone: 'primary' }, 'Save'),
          createElement(HeroesButton, { key: 's' }, 'Cancel'),
          createElement(HeroesClose, { key: 'c', onClick: onClose }),
        ]),
      },
      createElement(HeroesPanel, { title: 'Panel', ornate: true }, [
        createElement(ResourceCost, {
          key: 'rc',
          cost: { wood: 0, gold: 2500 },
          iconURL,
        }),
        createElement(CreatureArt, {
          key: 'art',
          portrait: { file: 'p.png', x: 0, y: 0, w: 64, h: 64 },
          label: 'Angel',
          assetURL: (file) => `/art/${file}`,
        }),
        createElement(EvolutionCard, { key: 'ev', name: 'Archangel', tier: 7 }),
        createElement(StatGrid, {
          key: 'st',
          stats: [{ label: 'ATK', value: 20 }],
        }),
        createElement(ArmySlot, { key: 'as1', name: 'Pikeman', count: 10 }),
        createElement(ArmySlot, { key: 'as2' }),
        createElement(ChoiceTile, { key: 'ct', name: 'Tile', subtitle: 'Sub' }),
        createElement(HeroesDataTable, {
          key: 'dt',
          label: 'Scores',
          columns: [
            { key: 'name', label: 'Hero' },
            { key: 'score', label: 'Score' },
          ],
          rows: [{ id: 1, name: 'Orrin', score: 100 }],
        }),
        createElement(ConfirmDialog, {
          key: 'cd',
          open: true,
          title: 'Sure?',
          onClose,
          onConfirm,
        }),
      ]),
    ),
  )

  expect(
    within(host).getByRole('table', { name: 'Scores', hidden: true }),
  ).not.toBeNull()
  expect(screen.getByRole('dialog', { name: 'Sure?' })).not.toBeNull()
})

it('handles heroes-kit PurchaseSummary and QuantityControl numeric and slider inputs', async () => {
  const onChange = vi.fn()
  const host = await renderInGameTheme(
    createElement(React.Fragment, null, [
      createElement(PurchaseSummary, {
        key: 'ps',
        available: 5,
        cost: { gold: 100 },
        quantity: 2,
        iconURL,
        onQuantity: onChange,
        quantityLabel: 'Long quantity label',
      }),
      createElement(QuantityControl, {
        key: 'qc',
        value: 1,
        max: 3,
        onChange,
      }),
    ]),
  )
  const inputs = within(host).getAllByRole('spinbutton')

  if (!(inputs[0] instanceof HTMLInputElement)) {
    throw new Error('Missing quantity input inputs[0]')
  }

  await setInputValue(inputs[0], '3')

  expect(onChange).toHaveBeenLastCalledWith(3)

  if (!(inputs[1] instanceof HTMLInputElement)) {
    throw new Error('Missing quantity input inputs[1]')
  }

  await setInputValue(inputs[1], 'abc')

  const sliders = within(host).getAllByRole('slider')

  if (!(sliders[0] instanceof HTMLInputElement)) {
    throw new Error('Missing quantity input sliders[0]')
  }

  await setInputValue(sliders[0], '4')

  expect(onChange).toHaveBeenLastCalledWith(4)
})

it('renders shared game primitives in FR and EN and exports game-components barrel', async () => {
  const onSelect = vi.fn()
  const hostFr = await renderInGameTheme(
    createElement(React.Fragment, null, [
      createElement(Picture, { key: 'p1', src: '/a.png' }),
      createElement(Picture, { key: 'p2', src: '' }),
      createElement(Cost, { key: 'c1', cost: null, iconURL }),
      createElement(Cost, { key: 'c2', cost: { gold: 0 }, iconURL }),
      createElement(Cost, { key: 'c3', cost: { gold: 50 }, iconURL }),
      createElement(Empty, { key: 'e1' }),
      createElement(Empty, { key: 'e2' }, 'Custom empty'),
      createElement(Status, { key: 's1', error: 'Boom' }, 'Ok'),
      createElement(Status, { key: 's2', busy: true }, 'Ok'),
      createElement(Status, { key: 's3' }, 'Ready'),
      createElement(
        Action,
        { key: 'a1', primary: true, onClick: vi.fn() },
        'Go',
      ),
      createElement(Action, { key: 'a2' }, 'Off'),
      createElement(SelectField, {
        key: 'sf',
        label: 'Faction',
        value: null,
        options: [{ value: 'castle', label: 'Castle' }],
        onChange: onSelect,
      }),
      createElement(Heading, { key: 'h1' }, 'Title'),
      createElement(ItemCopy, {
        key: 'ic1',
        title: 'Sword',
        description: '+2',
      }),
      createElement(ItemCopy, { key: 'ic2', title: 'Ring' }),
    ]),
    'fr',
  )

  expect(hostFr.textContent).toContain('Gratuit')
  expect(gameComponents.GameUIProvider).toBe(GameUIProvider)

  await chooseMuiSelectOption(within(hostFr).getByRole('combobox'), 'Castle')

  expect(onSelect).toHaveBeenCalledWith('castle')

  const hostEn = await renderInGameTheme(
    createElement(React.Fragment, null, [
      createElement(Cost, { key: 'c1', cost: null, iconURL }),
      createElement(Cost, { key: 'c2', cost: { gold: 0 }, iconURL }),
      createElement(Empty, { key: 'e1' }),
      createElement(Status, { key: 's2', busy: true }, 'Ok'),
    ]),
    'en',
  )

  expect(hostEn.textContent).toContain('Free')
  expect(hostEn.textContent).toContain('Loading…')
})

it('renders and disposes radar-runtime chart cleanly', async () => {
  const host = document.createElement('div')

  document.body.append(host)
  disposeRadar(host)
  await act(async () => {
    renderRadar(host, {
      series: [{ id: 'p1', label: 'Red', data: [4, 2, 5] }],
      metrics: [
        { name: 'Wood and ore', max: 10 },
        { name: 'Custom metric', max: 10 },
        { name: 'Army strength', max: 10 },
      ],
      height: 180,
      label: 'Kingdom radar',
    })
    renderRadar(host, {
      series: [{ id: 'p1', label: 'Red', data: [6, 3, 7] }],
      metrics: [
        { name: 'Bois et minerai', max: 10 },
        { name: 'Autre', max: 10 },
        { name: 'Revenus quotidiens', max: 10 },
      ],
      height: 100,
      label: 'Radar',
    })
  })

  expect(within(host).getByLabelText('Radar')).not.toBeNull()

  await act(async () => {
    disposeRadar(host)
  })

  expect(host.innerHTML).toBe('')
})
