import { it, expect, vi, afterEach } from 'vitest'
import {
  recruitmentFamilies,
  recruitMaximum,
  createRecruitmentHall,
} from '../../web/recruitment-families.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { localeSession } from '../../web/locale-state.mjs'

let resizeCallback = null
const originalStyleIterator = CSSStyleDeclaration.prototype[Symbol.iterator]

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  installScreenComponents().dispose()
  document.body.innerHTML = ''
  localeSession.language = 'en'
  delete window.goonkCreaturePreviewRects
  resizeCallback = null
  if (originalStyleIterator) {
    CSSStyleDeclaration.prototype[Symbol.iterator] = originalStyleIterator
  } else {
    delete CSSStyleDeclaration.prototype[Symbol.iterator]
  }
})

function setupHall(openBuildings = vi.fn()) {
  if (!CSSStyleDeclaration.prototype[Symbol.iterator]) {
    CSSStyleDeclaration.prototype[Symbol.iterator] = function* iterateStyle() {
      for (let index = 0; index < this.length; index += 1) {
        yield this[index]
      }
    }
  }
  vi.stubGlobal(
    'ResizeObserver',
    class MockResizeObserver {
      constructor(callback) {
        resizeCallback = callback
      }
      observe() {}
      disconnect() {}
    },
  )
  const app = document.createElement('div')
  app.id = 'mobile-app'
  app.dataset.mode = 'fort'
  app.getBoundingClientRect = () => ({ width: 390, height: 844 })
  const panel = document.createElement('div')
  app.append(panel)
  document.body.append(app)
  const command = vi.fn()
  const prices = (unit, qty) =>
    `<span class="price">${(unit.cost?.[6] || 10) * qty}</span>`
  const stats = () =>
    '<dl><dt>Attack</dt><dd>5<span class="ui-stat-full"> full</span></dd><dt>Defense</dt><dd>4</dd><dt>Damage</dt><dd>2</dd><dt>Health</dt><dd>10</dd><dt>Speed</dt><dd>6</dd><dt>Attaque</dt><dd>5</dd></dl>'
  const hall = createRecruitmentHall({
    panel,
    command,
    prices,
    stats,
    openBuildings,
  })
  return { app, panel, command, hall, openBuildings }
}

function makeState(overrides = {}) {
  return {
    turn: true,
    resources: [0, 0, 0, 0, 0, 0, 500],
    resourceTypes: [
      'wood',
      'mercury',
      'ore',
      'sulfur',
      'crystal',
      'gems',
      'gold',
    ],
    armies: [{ slots: [null, { id: 1 }] }],
    buildings: [{ id: 30, name: 'Tower' }],
    fortFamilies: [
      {
        level: 0,
        label: '{Archer} Family',
        count: 5,
        variants: [
          {
            id: 1,
            level: 0,
            rank: 0,
            name: 'Archer & <Bow>',
            built: true,
            count: 5,
            cost: [0, 0, 0, 0, 0, 0, 100],
          },
          {
            id: 2,
            level: 0,
            rank: 6,
            name: 'Marksman',
            built: false,
            count: 5,
            requiredBuildingId: 30,
            cost: [0, 0, 0, 0, 0, 0, 150],
          },
        ],
      },
      {
        level: 1,
        count: 1,
        variants: [
          {
            id: 3,
            level: 1,
            rank: 1,
            name: 'Pikeman',
            built: true,
            count: 0,
            cost: [0, 0, 0, 0, 0, 0, 50],
          },
        ],
      },
    ],
    ...overrides,
  }
}

it('computes recruitmentFamilies fallback and recruitMaximum bounds', () => {
  expect(recruitmentFamilies({})).toEqual([])
  const fromRows = recruitmentFamilies({
    fortRows: [
      { level: 0, count: 4, id: 10, name: 'Imp' },
      { level: 1, count: 2, id: 20, name: 'Gog' },
    ],
    recruits: [{ level: 0, id: 11, name: 'Familiar' }],
  })
  expect(fromRows[0].variants[0]).toMatchObject({
    id: 11,
    rank: 0,
    built: true,
  })
  expect(fromRows[1].variants[0]).toMatchObject({ id: 20 })
  expect(recruitMaximum(null)).toBe(0)
  expect(recruitMaximum({ built: false, count: 5 })).toBe(0)
  expect(recruitMaximum({ built: true, count: 5, cost: [10, 0] }, [25])).toBe(2)
  expect(recruitMaximum({ built: true })).toBe(0)
  expect(recruitMaximum({ built: true, count: 3, cost: [10] }, [])).toBe(0)
})

it('renders families, adjusts quantities, purchases, unlocks dwellings and handles double tap', () => {
  vi.useFakeTimers()
  const { panel, command, hall, openBuildings } = setupHall()
  hall.update(makeState())
  expect(panel.querySelector('.hall-stock')).toBeNull()
  expect(hall.canvases.length).toBe(3)
  vi.advanceTimersByTime(350)
  expect(command).toHaveBeenCalledWith(60, 0, 1)

  const input = panel.querySelector('input')
  panel.querySelector('[data-hall-more]').click()
  expect(input.value).toBe('2')
  panel.querySelector('[data-hall-less]').click()
  expect(input.value).toBe('1')
  panel.querySelector('[data-hall-max]').click()
  expect(input.value).toBe('5')
  input.value = '3'
  input.dispatchEvent(new Event('input'))
  expect(input.value).toBe('3')
  input.value = ''
  input.dispatchEvent(new Event('input'))
  expect(input.value).toBe('1')

  panel.querySelector('[data-hall-buy]').click()
  expect(command).toHaveBeenCalledWith(61, 0, 1, 1)
  panel.querySelector('[data-hall-buy]').click()
  expect(panel.querySelector('[data-hall-buy]').textContent).toBe('Recruiting…')
  hall.update(makeState({ armies: [{ slots: [{ id: 1, count: 2 }] }] }))
  expect(panel.querySelector('[data-hall-buy]').textContent).toContain(
    'Recruit',
  )

  hall.focusUnit(2)
  panel.querySelector('[data-hall-build]').click()
  expect(openBuildings).toHaveBeenCalledWith(30, 'Marksman', 2)
  hall.focusUnit(999)

  const firstBtn = panel.querySelector('[data-family-select="1"]')
  firstBtn.click()
  firstBtn.click()
  expect(command).toHaveBeenCalledWith(42, 1)
  firstBtn.dispatchEvent(new Event('focus'))
  hall.reset()
})

it('handles FR/EN button states, resize row heights, scroll preservation and missing units', () => {
  const { app, panel, hall } = setupHall(null)
  localeSession.language = 'fr'
  hall.update(makeState({ turn: false }))
  expect(panel.querySelector('[data-hall-buy]').textContent).toBe(
    'Disponible à ton tour',
  )

  const list = panel.querySelector('.hall-families')
  Object.defineProperty(list, 'clientHeight', {
    value: 400,
    configurable: true,
  })
  list.firstElementChild.getBoundingClientRect = () => ({ height: 180 })
  resizeCallback?.()
  expect(list.dataset.visibleRows).toBe('2')
  app.getBoundingClientRect = () => ({ width: 844, height: 390 })
  list.scrollTop = 90
  list.dispatchEvent(new Event('scroll'))
  resizeCallback?.()
  expect(list.dataset.visibleRows).toBe('1')

  hall.rememberScroll()
  hall.update(makeState({ armies: [{ slots: [{ id: 99 }] }] }))
  expect(panel.querySelector('[data-hall-buy]').textContent).toBe(
    'Garnison pleine',
  )
  hall.update(makeState())
  hall.focusUnit(3)
  expect(panel.querySelector('[data-hall-buy]').textContent).toBe(
    'Stock épuisé',
  )
  hall.update(makeState({ resources: [0, 0, 0, 0, 0, 0, 0] }))
  hall.focusUnit(1)
  expect(panel.querySelector('[data-hall-buy]').textContent).toBe(
    'Ressources insuffisantes',
  )
  hall.focusUnit(2)
  expect(panel.querySelector('[data-hall-buy]').textContent).toBe(
    'Bâtiment requis',
  )
  hall.reset()
})

it('handles EN button states, empty height/list resize guards and empty rosters', () => {
  const { panel, hall } = setupHall(null)
  localeSession.language = 'en'
  hall.update(makeState())
  hall.focusUnit(2)
  expect(panel.querySelector('[data-hall-buy]').textContent).toBe(
    'Dwelling required',
  )
  hall.update(makeState({ turn: false }))
  hall.focusUnit(1)
  expect(panel.querySelector('[data-hall-buy]').textContent).toBe(
    'Available on your turn',
  )
  hall.update(makeState({ armies: [{ slots: [{ id: 99 }] }] }))
  expect(panel.querySelector('[data-hall-buy]').textContent).toBe(
    'Garrison full',
  )
  hall.update(makeState())
  hall.focusUnit(3)
  expect(panel.querySelector('[data-hall-buy]').textContent).toBe('Sold out')
  hall.update(makeState({ resources: [0, 0, 0, 0, 0, 0, 0] }))
  hall.focusUnit(1)
  expect(panel.querySelector('[data-hall-buy]').textContent).toBe(
    'Not enough resources',
  )

  hall.update(
    makeState({
      fortFamilies: [
        {
          level: 2,
          count: 0,
          variants: [
            { id: 9, level: 2, rank: 0, name: null, built: false, count: 0 },
          ],
        },
      ],
    }),
  )
  const freshList = panel.querySelector('.hall-families')
  Object.defineProperty(freshList, 'clientHeight', {
    value: 0,
    configurable: true,
  })
  resizeCallback?.()
  panel.innerHTML = ''
  resizeCallback?.()
  hall.rememberScroll()
  hall.update({ fortFamilies: [] })
  hall.reset()
})
