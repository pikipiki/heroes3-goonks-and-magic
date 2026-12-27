import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'

import { VerticalTabs } from './VerticalTabs'

import type { VerticalTabsItem } from './VerticalTabs.types'

const TAB_ITEMS: readonly VerticalTabsItem[] = [
  { value: 'ready', label: 'Ready', controls: 'ready-panel' },
  { label: 'Unavailable', disabled: true },
  { key: 'commands-key', label: 'Commands' },
]
const SECTION_LABEL = 'Army sections'
const COMMANDS_INDEX = 2
const BAR_CLASS = 'additional-tab-style'

it('renders the named tablist, preserves disabled tabs and reports the selected index', async () => {
  const change = vi.fn()
  const player = userEvent.setup()

  render(
    <VerticalTabs
      value="ready"
      items={TAB_ITEMS}
      label={SECTION_LABEL}
      onChange={change}
    />,
  )

  const tablist = screen.getByRole('tablist', { name: SECTION_LABEL })
  const ready = screen.getByRole('tab', { name: 'Ready' })
  const disabled = screen.getByRole('tab', { name: 'Unavailable' })
  const commands = screen.getByRole('tab', { name: 'Commands' })

  await player.click(commands)

  expect(tablist).toHaveAttribute('aria-orientation', 'vertical')
  expect(ready).toHaveAttribute('aria-controls', 'ready-panel')
  expect(disabled).toBeDisabled()
  expect(change).toHaveBeenCalledExactlyOnceWith(
    expect.anything(),
    COMMANDS_INDEX,
  )
})

it('uses a horizontal tablist when requested', () => {
  render(
    <VerticalTabs
      orientation="horizontal"
      value="ready"
      items={TAB_ITEMS}
      label={SECTION_LABEL}
    />,
  )

  expect(
    screen.getByRole('tablist', { name: SECTION_LABEL }),
  ).not.toHaveAttribute('aria-orientation')
})

it('uses the screen orientation for responsive tabs and keeps the supplied indicator', () => {
  const matchMedia = vi.fn(() => ({
    matches: true,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }))

  vi.stubGlobal('matchMedia', matchMedia)

  render(
    <VerticalTabs
      orientation="responsive"
      label={SECTION_LABEL}
      className={BAR_CLASS}
      indicatorSide="right"
    />,
  )

  expect(screen.getByRole('tablist', { name: SECTION_LABEL })).toHaveAttribute(
    'aria-orientation',
    'vertical',
  )
  expect(screen.getByRole('navigation')).toHaveClass(BAR_CLASS)
  expect(screen.getByRole('navigation')).toHaveAttribute(
    'data-indicator-side',
    'right',
  )

  vi.unstubAllGlobals()
})
