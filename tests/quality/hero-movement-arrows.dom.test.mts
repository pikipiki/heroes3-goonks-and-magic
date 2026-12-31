import { within } from 'storybook/test'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import {
  heroMovementNode,
  watchHeroMovement,
} from '../../web/hero-movement.mjs'
import { setElementSize } from './mobile-fixtures.mts'

import { required } from '../../src/browser/required-value.mts'
import type {
  ResourceListener,
  ResourceEvents,
} from './hero-movement-arrows.dom.test.types.mts'

const available = 323
const arrowsWidth = 80
const heroes = [
  { id: 1, name: 'Christian', movement: 1500 },
  { id: 2, name: 'Catherine', movement: 760 },
]
let navigation: HTMLElement
let contentWidth: number
let paint: () => void
let resourceLoaded: ResourceListener

const arrow = (name: string) =>
  within(navigation).queryByRole<HTMLButtonElement>('button', { name })

beforeEach(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe = vi.fn()
    },
  )
  navigation = document.createElement('nav')
  navigation.append(
    required(
      heroMovementNode({ turn: true, heroId: 1, heroes }),
      'hero roster',
    ),
  )
  document.body.append(navigation)

  const list = within(navigation).getByRole('list')
  const summary = list.parentElement

  if (summary === null) {
    throw new Error('Missing roster parent')
  }

  setElementSize(summary, available, 48)

  const visible = () =>
    available - (arrow('More heroes') === null ? 0 : arrowsWidth)

  Object.defineProperties(list, {
    clientWidth: { get: visible },
    scrollWidth: { get: () => Math.max(contentWidth, visible()) },
  })

  const listen = vi.spyOn<ResourceEvents, 'addEventListener'>(
    document,
    'addEventListener',
  )

  paint = watchHeroMovement(navigation)
  resourceLoaded = required(
    listen.mock.calls.find(([type]) => type === 'load'),
    'load handler',
  )[1]
  listen.mockRestore()
})

afterEach(() => {
  contentWidth = 0
  paint()
  document.body.replaceChildren()
  vi.unstubAllGlobals()
})

it('shows the same arrows for the same content whatever was painted before', () => {
  contentWidth = 263
  paint()

  expect(arrow('More heroes')).toBeNull()

  contentWidth = 391
  paint()

  expect(arrow('More heroes')).not.toBeNull()

  const initialPreviousArrow = arrow('Previous heroes')

  if (initialPreviousArrow === null) {
    throw new Error('Missing Previous arrow')
  }

  expect(initialPreviousArrow.disabled).toBe(true)

  contentWidth = 263
  paint()

  expect(arrow('More heroes')).toBeNull()
  expect(arrow('Previous heroes')).toBeNull()
})

it('measures the roster again once a late stylesheet is applied', () => {
  contentWidth = 391
  paint()
  contentWidth = 263

  const picture = document.createElement('img')
  const sheet = document.createElement('link')

  sheet.rel = 'stylesheet'
  document.body.append(picture, sheet)

  resourceLoaded({ target: picture })

  expect(arrow('More heroes')).not.toBeNull()

  resourceLoaded({ target: sheet })

  expect(arrow('More heroes')).toBeNull()
})

it('leaves the next arrow usable when the arrows themselves hide a hero', () => {
  contentWidth = available + 2
  paint()

  const moreArrow = arrow('More heroes')

  if (moreArrow === null) {
    throw new Error('Missing More arrow')
  }

  expect(moreArrow.disabled).toBe(false)

  const previousArrow = arrow('Previous heroes')

  if (previousArrow === null) {
    throw new Error('Missing Previous arrow')
  }

  expect(previousArrow.disabled).toBe(true)
})

it('mounts a usable arrow when the native fixture omits its label', () => {
  contentWidth = 391
  paint()

  const slot = required(
    required(arrow('More heroes'), 'next arrow').parentElement,
    'arrow slot',
  )

  contentWidth = 263
  paint()
  slot.removeAttribute('data-hero-scroll-label')
  contentWidth = 391
  paint()

  const unlabeled = within(slot).getByRole<HTMLButtonElement>('button')

  expect(unlabeled.getAttribute('aria-label')).toBe('')
  expect(unlabeled.disabled).toBe(false)
})

it('returns to the selected hero when a used arrow disappears', () => {
  contentWidth = 391
  paint()
  required(arrow('More heroes'), 'next arrow').focus()

  expect(document.activeElement).toBe(arrow('More heroes'))

  contentWidth = 263
  paint()

  expect(document.activeElement).toBe(
    within(navigation).getByRole('button', { name: /Christian/ }),
  )
})

it('takes down the arrows of a roster that the page replaced', () => {
  contentWidth = 391
  paint()

  const slot = required(
    required(arrow('More heroes'), 'next arrow').parentElement,
    'arrow slot',
  )

  navigation.replaceChildren()
  paint()

  expect(within(slot).queryByRole('button')).toBeNull()
  expect(arrow('More heroes')).toBeNull()
})
