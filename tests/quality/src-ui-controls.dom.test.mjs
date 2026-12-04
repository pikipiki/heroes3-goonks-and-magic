import React, { act, createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { it, expect, vi, afterEach } from 'vitest'
import MenuItem from '@mui/material/MenuItem'
import { ThemeProvider } from '@mui/material/styles'
import { heroesTheme, heroesTokens } from '../../src/ui/theme.mjs'
import * as uiComponents from '../../src/ui/components.mjs'
import UpwardSelect from '../../src/ui/upward-select.mjs'
import { VerticalTabs } from '../../src/ui/vertical-tabs.mjs'
import { SplitButton } from '../../src/ui/split-button.mjs'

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

async function renderNode(element) {
  const host = document.createElement('div')
  document.body.append(host)
  activeRoot = createRoot(host)
  await act(async () => {
    activeRoot.render(
      createElement(ThemeProvider, { theme: heroesTheme }, element),
    )
  })
  return host
}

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

it('renders VerticalTabs in vertical, horizontal and responsive orientations', async () => {
  const handleChange = vi.fn()
  const items = [
    { value: 'one', label: 'First', id: 'tab-1', controls: 'panel-1' },
    { key: 'custom-two', label: 'Second', disabled: true },
    { label: 'Third' },
  ]
  const host = await renderNode(
    createElement(VerticalTabs, {
      value: 'one',
      onChange: handleChange,
      items,
      label: 'Sections',
      className: 'extra-tabs',
      indicatorSide: 'right',
    }),
  )
  expect(host.querySelector('.ui-vertical-tabs.extra-tabs')).toBeTruthy()
  expect(host.querySelectorAll('[data-mui-component="Tab"]')).toHaveLength(3)
  await act(async () => {
    activeRoot.render(
      createElement(
        ThemeProvider,
        { theme: heroesTheme },
        createElement(VerticalTabs, {
          value: 0,
          onChange: handleChange,
          orientation: 'responsive',
          label: 'Responsive',
        }),
      ),
    )
  })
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
  await act(async () => {
    activeRoot.render(
      createElement(
        ThemeProvider,
        { theme: heroesTheme },
        createElement(VerticalTabs, {
          value: 0,
          onChange: handleChange,
          orientation: 'responsive',
          items: [{ label: 'Only' }],
          label: 'Landscape',
        }),
      ),
    )
  })
  expect(host.querySelector('.MuiTabs-vertical')).toBeTruthy()
})

it('renders SplitButton, triggers confirm, toggles menu and selects options', async () => {
  const onConfirm = vi.fn()
  const onSelect = vi.fn()
  const host = await renderNode(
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
  const actionBtn = host.querySelector('.ui-split-button__action')
  const toggleBtn = host.querySelector('.ui-split-button__toggle')
  await act(async () => {
    actionBtn.click()
    toggleBtn.click()
  })
  expect(onConfirm).toHaveBeenCalledTimes(1)
  expect(toggleBtn.getAttribute('aria-expanded')).toBe('true')
  const menuItems = [...document.querySelectorAll('[role="menuitem"]')]
  expect(menuItems).toHaveLength(2)
  await act(async () => {
    menuItems[0].click()
  })
  expect(onSelect).toHaveBeenCalledWith('atk', {
    value: 'atk',
    label: 'Attack',
  })
  await act(async () => {
    toggleBtn.click()
  })
  await act(async () => {
    document.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
    )
    document.querySelector('.MuiBackdrop-root')?.click()
  })
  expect(toggleBtn.getAttribute('aria-expanded')).toBe('false')
  await act(async () => {
    activeRoot.render(
      createElement(
        ThemeProvider,
        { theme: heroesTheme },
        createElement(SplitButton, {}, 'Empty'),
      ),
    )
  })
  expect(host.querySelector('.ui-split-button__toggle').disabled).toBe(true)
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

  const host = await renderNode(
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
  window.dispatchEvent(new Event('resize'))

  await act(async () => {
    activeRoot.render(
      createElement(
        ThemeProvider,
        { theme: heroesTheme },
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
      ),
    )
  })
  expect(refObj.current).toBeTruthy()
  const combobox = host.querySelector('[role="combobox"]')
  await act(async () => {
    combobox.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
  })
  expect(onOpen).toHaveBeenCalledTimes(1)
  await act(async () => {
    document.querySelector('.MuiBackdrop-root')?.click()
  })
  expect(onClose).toHaveBeenCalledTimes(1)

  await act(async () => {
    activeRoot.render(
      createElement(
        ThemeProvider,
        { theme: heroesTheme },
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
      ),
    )
  })
  expect(
    document.querySelector('[data-ui-select-direction="down"]'),
  ).toBeTruthy()
})

it('flips UpwardSelect upward when below space is smaller than above and handles missing rect', async () => {
  Object.defineProperty(window, 'innerHeight', {
    value: 300,
    configurable: true,
  })
  const refObj = { current: null }
  await renderNode(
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
  await act(async () => {
    window.dispatchEvent(new Event('resize'))
  })
  expect(document.querySelector('[data-ui-select-direction="up"]')).toBeTruthy()
  refObj.current.getBoundingClientRect = () => ({})
  await act(async () => {
    window.dispatchEvent(new Event('resize'))
  })
  expect(refObj.current).toBeTruthy()
})
