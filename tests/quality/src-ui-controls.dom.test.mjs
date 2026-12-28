import React, { act, createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { screen, waitFor } from 'storybook/test'
import { it, expect, vi, afterEach } from 'vitest'
import MenuItem from '@mui/material/MenuItem'
import { ThemeProvider } from '@mui/material/styles'
import { heroesTheme, heroesTokens } from '../../src/styles/theme.mts'
import * as uiComponents from '../../src/components/material/components.mjs'
import UpwardSelect from '../../src/components/material/UpwardSelect/UpwardSelect.mjs'
import { VerticalTabs } from '../../src/components/material/VerticalTabs/VerticalTabs.js'
import { SplitButton } from '../../src/components/material/SplitButton/SplitButton.js'
import { signalWindow } from './browser-signal-fixtures.mjs'
import { reactPlayer, inReact } from './react-player-fixtures.mjs'

globalThis.IS_REACT_ACT_ENVIRONMENT = true

let activeRoot = null

afterEach(async () => {
  if (activeRoot) {
    await act(async () => {
      activeRoot.unmount()
    })
    activeRoot = null
  }

  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

async function show(element) {
  if (!activeRoot) {
    const host = document.createElement('div')

    document.body.append(host)
    activeRoot = createRoot(host)
  }

  await act(async () => {
    activeRoot.render(
      createElement(ThemeProvider, { theme: heroesTheme }, element),
    )
  })
}

const namedButton = (name) => screen.getByRole('button', { name })

const direction = () =>
  screen.getByRole('listbox').closest('[data-ui-select-direction]').dataset
    .uiSelectDirection

it('evaluates heroesTheme style overrides, exposes heroesTokens and re-exports src/ui components', () => {
  expect(heroesTokens.primary).toBe('#edca84')
  expect(heroesTokens['font-title']).toContain('22px')
  expect(heroesTokens['font-resource-value']).toContain('Arial')
  expect(uiComponents.heroesTheme).toBe(heroesTheme)
  expect(uiComponents.VerticalTabs).toBe(VerticalTabs)
  expect(uiComponents.SplitButton).toBe(SplitButton)
  expect(uiComponents.Select).toBe(UpwardSelect)

  for (const config of Object.values(heroesTheme.components)) {
    const overrides = config?.styleOverrides || {}

    for (const override of Object.values(overrides)) {
      if (typeof override === 'function') {
        expect(override({ theme: heroesTheme })).toBeTruthy()
      }
    }
  }
})

it('uses the chip palette tone when it supplies a main color', () => {
  const chipStyles = heroesTheme.components.MuiChip.styleOverrides.root

  const evaluateTone = (color) =>
    chipStyles({ theme: heroesTheme, ownerState: { color } })

  const success = heroesTheme.palette.success.main
  const fallbackColor = heroesTheme.palette.primary.main
  const fallbackBorder = heroesTheme.palette.divider
  const paletteWithUnusableTone = {
    ...heroesTheme.palette,
    custom: { main: 0 },
  }
  const unusableTone = chipStyles({
    theme: { ...heroesTheme, palette: paletteWithUnusableTone },
    ownerState: { color: 'custom' },
  })

  expect(evaluateTone('success')).toMatchObject({
    color: success,
    borderColor: success,
  })
  expect(evaluateTone('text')).toMatchObject({
    color: fallbackColor,
    borderColor: fallbackBorder,
  })
  expect(unusableTone).toMatchObject({
    color: fallbackColor,
    borderColor: fallbackBorder,
  })
})

it('renders VerticalTabs in vertical, horizontal and responsive orientations', async () => {
  const handleChange = vi.fn()
  const items = [
    { value: 'one', label: 'First', id: 'tab-1', controls: 'panel-1' },
    { key: 'custom-two', label: 'Second', disabled: true },
    { label: 'Third' },
  ]

  await show(
    createElement(VerticalTabs, {
      value: 'one',
      onChange: handleChange,
      items,
      label: 'Sections',
      className: 'extra-tabs',
      indicatorSide: 'right',
    }),
  )

  const sections = screen.getByRole('tablist', { name: 'Sections' })

  expect([...sections.closest('nav').classList]).toEqual(
    expect.arrayContaining(['ui-vertical-tabs', 'extra-tabs']),
  )
  expect(sections.getAttribute('aria-orientation')).toBe('vertical')

  const tabs = screen.getAllByRole('tab')

  expect(tabs.map((tab) => [tab.textContent, tab.disabled])).toEqual([
    ['First', false],
    ['Second', true],
    ['Third', false],
  ])
  expect(tabs[0].getAttribute('aria-controls')).toBe('panel-1')

  await reactPlayer().click(tabs[2])

  expect(handleChange).toHaveBeenCalledExactlyOnceWith(expect.anything(), 2)

  await show(
    createElement(VerticalTabs, {
      value: 0,
      onChange: handleChange,
      orientation: 'responsive',
      label: 'Responsive',
    }),
  )
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({
      matches: true,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
    })),
  )
  await show(
    createElement(VerticalTabs, {
      value: 0,
      onChange: handleChange,
      orientation: 'responsive',
      items: [{ label: 'Only' }],
      label: 'Landscape',
    }),
  )

  const landscape = screen.getByRole('tablist', { name: 'Landscape' })

  expect(landscape.getAttribute('aria-orientation')).toBe('vertical')
})

it('renders SplitButton, triggers confirm, toggles menu and selects options', async () => {
  const onConfirm = vi.fn()
  const onSelect = vi.fn()

  await show(
    createElement(
      SplitButton,
      {
        options: [
          { value: 'atk', label: 'Attack' },
          { label: 'Fallback', disabled: true },
        ],
        value: 'atk',
        onConfirm,
        onSelect,
        className: 'custom-split',
        confirmProps: { className: 'confirm-extra' },
      },
      'Confirm',
    ),
  )

  const user = reactPlayer()
  const toggleBtn = namedButton('Choose option')

  await user.click(namedButton('Confirm'))
  await user.click(toggleBtn)

  expect(onConfirm).toHaveBeenCalledTimes(1)
  expect(toggleBtn.getAttribute('aria-expanded')).toBe('true')
  expect(
    screen
      .getAllByRole('menuitem')
      .map((item) => [item.textContent, item.getAttribute('aria-disabled')]),
  ).toEqual([
    ['Attack', null],
    ['Fallback', 'true'],
  ])

  await user.click(screen.getByRole('menuitem', { name: 'Attack' }))

  expect(onSelect).toHaveBeenCalledWith('atk', {
    value: 'atk',
    label: 'Attack',
  })

  await waitFor(() => expect(screen.queryByRole('menu')).toBeNull())
  await user.click(toggleBtn)

  expect(toggleBtn.getAttribute('aria-expanded')).toBe('true')

  await user.keyboard('{Escape}')

  expect(toggleBtn.getAttribute('aria-expanded')).toBe('false')

  await show(createElement(SplitButton, {}, 'Empty'))

  expect(namedButton('Choose option').disabled).toBe(true)
})

it('measures UpwardSelect direction (auto, up, down), forwards refs and handles paper slotProps', async () => {
  const onOpen = vi.fn()
  const onClose = vi.fn()
  const refFn = vi.fn()
  const refObj = { current: null }
  const paperSlotFn = vi.fn(() => ({ 'data-custom': 'yes' }))

  Object.defineProperty(window, 'innerHeight', {
    value: 200,
    configurable: true,
  })

  await show(
    createElement(
      UpwardSelect,
      {
        ref: refFn,
        value: 'a',
        open: true,
        menuDirection: 'auto',
        onOpen,
        onClose,
        MenuProps: { slotProps: { paper: paperSlotFn } },
      },
      createElement(MenuItem, { value: 'a' }, 'Alpha'),
      createElement(MenuItem, { value: 'b' }, 'Beta'),
    ),
  )

  expect(refFn).toHaveBeenCalled()
  expect(paperSlotFn).toHaveBeenCalled()

  inReact(signalWindow, 'resize')

  await show(
    createElement(
      UpwardSelect,
      {
        ref: refObj,
        value: 'a',
        menuDirection: 'up',
        onOpen,
        onClose,
      },
      createElement(MenuItem, { value: 'a' }, 'Alpha'),
    ),
  )

  expect(refObj.current).toBeTruthy()

  const user = reactPlayer()

  await user.click(screen.getByRole('combobox'))

  expect(onOpen).toHaveBeenCalledTimes(1)
  expect(direction()).toBe('up')

  await user.keyboard('{Escape}')

  expect(onClose).toHaveBeenCalledTimes(1)

  await show(
    createElement(
      UpwardSelect,
      {
        value: 'a',
        open: true,
        menuDirection: 'down',
        MenuProps: { slotProps: { paper: { style: { minWidth: 100 } } } },
      },
      createElement(MenuItem, { value: 'a' }, 'Alpha'),
    ),
  )

  expect(direction()).toBe('down')
})

it('flips UpwardSelect upward when below space is smaller than above and handles missing rect', async () => {
  Object.defineProperty(window, 'innerHeight', {
    value: 300,
    configurable: true,
  })

  const refObj = { current: null }

  await show(
    createElement(
      UpwardSelect,
      {
        ref: refObj,
        value: 'a',
        open: true,
        menuDirection: 'auto',
      },
      createElement(MenuItem, { value: 'a' }, 'Alpha'),
      createElement(MenuItem, { value: 'b' }, 'Beta'),
    ),
  )
  refObj.current.getBoundingClientRect = () => ({ top: 260, bottom: 290 })
  inReact(signalWindow, 'resize')

  expect(direction()).toBe('up')

  refObj.current.getBoundingClientRect = () => ({})
  inReact(signalWindow, 'resize')

  expect(refObj.current).toBeTruthy()
})
