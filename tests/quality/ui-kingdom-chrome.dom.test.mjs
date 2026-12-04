import { afterEach, expect, it, vi } from 'vitest'

const doubles = vi.hoisted(() => ({
  heroSummary: [],
  purchase: [],
  rail: [],
}))
vi.mock('../../web/ui/hero-summary.mjs', () => ({
  useHeroSummary: (...args) => doubles.heroSummary.push(args),
}))
vi.mock('../../web/ui/purchase-context.mjs', () => ({
  usePurchaseContext: (root) => doubles.purchase.push(root),
}))
vi.mock('../../web/ui/rail-chrome.mjs', () => ({
  useRailChrome: (root) => doubles.rail.push(root),
}))

const { useKingdomChrome } = await import('../../web/ui/kingdom-chrome.mjs')

afterEach(() => {
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
  for (const list of Object.values(doubles)) list.length = 0
})

function mountApp(mode) {
  const root = document.createElement('section')
  root.dataset.mode = mode
  root.innerHTML =
    '<header class="mobile-top"><div class="mobile-resources"></div><div class="mobile-calendar"></div></header>'
  document.body.append(root)
  const size = { width: 900, height: 400 }
  Object.defineProperty(root, 'clientWidth', { get: () => size.width })
  Object.defineProperty(root, 'clientHeight', { get: () => size.height })
  const header = root.querySelector('.mobile-top')
  header.getBoundingClientRect = () => ({ height: 47.2 })
  return { root, header, size }
}

it('moves the calendar to the map rail in short landscape views', () => {
  const observers = []
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback) {
        observers.push(callback)
      }
      observe() {}
    },
  )
  const { root, header, size } = mountApp('map')
  const calendar = root.querySelector('.mobile-calendar')
  useKingdomChrome(root)
  useKingdomChrome(root)
  expect(observers).toHaveLength(1)
  expect(root.dataset.uiMapRail).toBe('true')
  expect(calendar.parentElement).toBe(root)
  expect(calendar.classList.contains('ui-rail-calendar')).toBe(true)
  expect(root.style.getPropertyValue('--ui-kingdom-chrome-height')).toBe('48px')
  size.height = 700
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
  hero.innerHTML = '<div class="hero-card-head"></div>'
  root.append(hero)
  useKingdomChrome(root)
  expect(root.dataset.uiTownRail).toBe('true')
  expect(doubles.heroSummary).toEqual([
    [hero, hero.querySelector('.hero-card-head')],
  ])
})
