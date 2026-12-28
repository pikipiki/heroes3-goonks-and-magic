import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import '@testing-library/jest-dom/vitest'
import { createElement } from 'react'
import { expect, it, vi } from 'vitest'
import { useHeroSummary } from '../../generated/web/ui/hero-summary.mjs'
import { useRailChrome } from '../../generated/web/ui/rail-chrome.mjs'
import { refreshScreenComponents } from '../../generated/web/ui/screen.mjs'
import { Button } from '../../src/components/material/components.mjs'
import type { ReactElement } from 'react'

const LANDSCAPE_WIDTH = 844
const PORTRAIT_WIDTH = 390
const HEADER_BOUNDS = new DOMRect(0, 0, LANDSCAPE_WIDTH, 40)

function renderRail(
  landscape: boolean,
  closeHero: () => void,
  reactOwned = true,
  insideGame = true,
): ReactElement {
  const quantity = createElement(
    'span',
    { className: 'resource-quantity' },
    '250',
  )
  const gold = createElement('span', { 'aria-label': 'Gold 250' }, quantity)
  const strip = createElement('div', { className: 'mobile-resources' }, gold)
  const kingdom = createElement(
    'nav',
    { className: 'mobile-top', 'aria-label': 'Kingdom' },
    strip,
  )
  const close = createElement(
    Button,
    {
      type: 'button',
      className: 'ui-header-close-control',
      onClick: closeHero,
    },
    reactOwned ? 'Close' : 'Native exit',
  )
  const mirror = landscape
    ? createElement('div', { className: 'ui-purchase-resources' })
    : null
  const rail = createElement(
    'div',
    { className: 'ui-modal-rail-chrome', 'data-react-hero-rail': true },
    close,
    mirror,
  )
  const header = createElement(
    'header',
    { className: 'hero-card-head', 'aria-label': 'Hero title' },
    rail,
  )
  const hero = createElement(
    'section',
    {
      className: 'hero-equipment-page',
      'data-react-hero-shell': reactOwned ? true : undefined,
      'aria-label': 'Hero',
    },
    header,
  )

  const dialog = createElement('div', { className: 'MuiDialog-paper' }, hero)

  const appId = insideGame ? 'mobile-app' : undefined
  const appLabel = insideGame ? 'Game' : 'Standalone hero'

  return createElement(
    'main',
    { id: appId, 'aria-label': appLabel, 'data-mode': 'town' },
    kingdom,
    dialog,
  )
}

it('preserves the React close and mirrors resources into its landscape host', async () => {
  const closeHero = vi.fn()
  const view = render(renderRail(false, closeHero, false))
  const viewport = screen.getByRole('main', { name: 'Game' })
  const hero = screen.getByRole('region', { name: 'Hero' })
  const kingdom = screen.getByRole('navigation', { name: 'Kingdom' })
  const header = within(hero).getByLabelText('Hero title')
  const user = userEvent.setup()
  const width = vi.spyOn(viewport, 'clientWidth', 'get')
  const height = vi.spyOn(viewport, 'clientHeight', 'get')

  width.mockReturnValue(LANDSCAPE_WIDTH)
  height.mockReturnValue(PORTRAIT_WIDTH)
  vi.spyOn(kingdom, 'getBoundingClientRect').mockReturnValue(HEADER_BOUNDS)
  vi.spyOn(header, 'getBoundingClientRect').mockReturnValue(HEADER_BOUNDS)
  useRailChrome(viewport)

  const legacyClose = screen.getByRole('button', { name: 'Close' })

  view.rerender(renderRail(false, closeHero))
  refreshScreenComponents(hero)

  const originalClose = within(hero).getByRole('button', { name: 'Close' })

  expect(legacyClose).not.toBeInTheDocument()
  expect(within(hero).queryByRole('listitem')).not.toBeInTheDocument()

  view.rerender(renderRail(true, closeHero))
  useRailChrome(viewport)

  expect(screen.getAllByRole('button', { name: 'Close' })).toEqual([
    originalClose,
  ])
  expect(
    within(hero).getByRole('listitem', { name: 'Gold 250' }),
  ).toHaveTextContent('250')

  view.rerender(renderRail(false, closeHero))
  width.mockReturnValue(PORTRAIT_WIDTH)
  height.mockReturnValue(LANDSCAPE_WIDTH)
  useRailChrome(viewport)
  await user.click(originalClose)

  expect(within(hero).getByRole('button', { name: 'Close' })).toBe(
    originalClose,
  )
  expect(within(hero).queryByRole('listitem')).not.toBeInTheDocument()
  expect(closeHero).toHaveBeenCalledOnce()
})

it('keeps the header untouched when a React hero shell is displayed independently', () => {
  const closeHero = vi.fn()

  render(renderRail(false, closeHero, true, false))

  const viewport = screen.getByRole('main', { name: 'Standalone hero' })
  const hero = within(viewport).getByRole('region', { name: 'Hero' })
  const header = within(hero).getByLabelText('Hero title')
  const close = within(header).getByRole('button', { name: 'Close' })

  useHeroSummary(hero, header)
  refreshScreenComponents(hero)

  expect(within(header).getByRole('button', { name: 'Close' })).toBe(close)
})
