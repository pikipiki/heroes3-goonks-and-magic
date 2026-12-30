import { afterEach, expect, it, vi } from 'vitest'

import type {
  ChromeCalls,
  MeasuredHeader,
  MountedKingdom,
} from './ui-kingdom-chrome.dom.test.types.mts'

const doubles = vi.hoisted((): ChromeCalls => ({
  heroSummary: [],
  purchase: [],
  rail: [],
}))

vi.mock('../../web/ui/hero-summary.mjs', () => ({
  useHeroSummary: (...args: HTMLElement[]) => doubles.heroSummary.push(args),
}))
vi.mock('../../web/ui/purchase-context.mjs', () => ({
  usePurchaseContext: (root: HTMLElement) => doubles.purchase.push(root),
}))
vi.mock('../../web/ui/rail-chrome.mjs', () => ({
  useRailChrome: (root: HTMLElement) => doubles.rail.push(root),
}))

const { useKingdomChrome } = await import('../../web/ui/kingdom-chrome.mjs')

afterEach(() => {
  vi.unstubAllGlobals()
  document.body.innerHTML = ''

  for (const list of Object.values(doubles)) list.length = 0
})

function mountApp(mode: string): MountedKingdom {
  const root = document.createElement('section')

  root.dataset.mode = mode

  const header: MeasuredHeader = document.createElement('header')
  const resources = document.createElement('div')
  const calendar = document.createElement('div')

  header.className = 'mobile-top'
  resources.className = 'mobile-resources'
  calendar.className = 'mobile-calendar'
  header.append(resources, calendar)
  root.append(header)
  document.body.append(root)

  const size = { width: 900, height: 400 }

  Object.defineProperty(root, 'clientWidth', { get: () => size.width })
  Object.defineProperty(root, 'clientHeight', { get: () => size.height })
  header.getBoundingClientRect = () => ({ height: 47.2 })

  return { root, header, calendar, size }
}

it('moves the calendar to the map rail in short landscape views', () => {
  const observers: Array<() => void> = []

  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback: () => void) {
        observers.push(callback)
      }
      observe() {}
    },
  )

  const { root, header, calendar, size } = mountApp('map')

  useKingdomChrome(root)
  useKingdomChrome(root)

  expect(observers).toHaveLength(1)
  expect(root.dataset.uiMapRail).toBe('true')
  expect(calendar.parentElement).toBe(root)
  expect(calendar.classList.contains('ui-rail-calendar')).toBe(true)
  expect(root.style.getPropertyValue('--ui-kingdom-chrome-height')).toBe('48px')

  size.height = 700

  if (observers[0] === undefined) {
    throw new Error('Missing resize observer')
  }

  observers[0]()

  expect(root.dataset.uiMapRail).toBe('false')
  expect(calendar.parentElement).toBe(header)
  expect(doubles.purchase).toHaveLength(3)
  expect(doubles.rail).toHaveLength(3)
})

it('summarises the visible hero page in a town rail', () => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
    },
  )

  const { root } = mountApp('town')
  const hero = document.createElement('div')

  hero.className = 'hero-equipment-page'

  const heroHeader = document.createElement('div')

  heroHeader.className = 'hero-card-head'
  hero.append(heroHeader)
  root.append(hero)
  useKingdomChrome(root)

  expect(root.dataset.uiTownRail).toBe('true')
  expect(doubles.heroSummary).toEqual([[hero, heroHeader]])
})
