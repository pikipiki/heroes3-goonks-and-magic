import { userEvent, within } from 'storybook/test'
import { it, expect, vi, afterEach } from 'vitest'
import {
  recruitmentFamilies,
  recruitMaximum,
  createRecruitmentHall,
} from '../../web/recruitment-families.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { localeSession } from '../../web/locale-state.mjs'
import { reportScroll } from './browser-signal-fixtures.mjs'
import { flushAsync, simulateClock } from './simulated-clock-fixture.mjs'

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

const button = (panel, name) => within(panel).getByRole('button', { name })

const rosterList = (panel) =>
  within(panel).getByLabelText('Creature evolution families')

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

it('renders families, adjusts quantities, purchases, unlocks dwellings and handles double tap', async () => {
  simulateClock()

  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
  const { panel, command, hall, openBuildings } = setupHall()

  hall.update(makeState())

  expect(
    within(panel)
      .getAllByText(/available$/u)
      .map((stock) => stock.textContent),
  ).toEqual(['5 available', '1 available'])
  expect(hall.canvases.length).toBe(3)

  await flushAsync(319)

  expect(command).not.toHaveBeenCalled()

  await flushAsync(1)

  expect(command).toHaveBeenCalledWith(60, 0, 1)

  const input = within(panel).getByRole('spinbutton', {
    name: 'Recruit quantity',
  })

  await user.click(button(panel, 'Increase quantity'))

  expect(input.value).toBe('2')

  await user.click(button(panel, 'Decrease quantity'))

  expect(input.value).toBe('1')

  await user.click(button(panel, 'Max'))

  expect(input.value).toBe('5')

  await user.clear(input)

  expect(button(panel, 'Recruit 1').disabled).toBe(false)

  await user.type(input, '3')

  expect(input.value).toBe('3')
  expect(button(panel, 'Recruit 3').disabled).toBe(false)

  await user.clear(input)

  const buy = button(panel, 'Recruit 1')

  await user.click(buy)

  expect(input.value).toBe('1')
  expect(command).toHaveBeenLastCalledWith(61, 0, 1, 1)

  const purchases = command.mock.calls.length

  expect(buy.textContent).toBe('Recruiting…')
  expect(buy.disabled).toBe(true)

  await user.click(buy)

  expect(command).toHaveBeenCalledTimes(purchases)

  hall.update(makeState({ armies: [{ slots: [{ id: 1, count: 2 }] }] }))

  expect(button(panel, 'Recruit 1')).toBe(buy)

  hall.focusUnit(2)
  await user.click(button(panel, /^How to unlock/u))

  expect(openBuildings).toHaveBeenCalledWith(30, 'Marksman', 2)

  hall.focusUnit(999)

  expect(within(panel).getByRole('heading', { name: 'Marksman' })).toBeTruthy()

  const archer = button(panel, 'Archer & <Bow>, form I, unlocked')

  await user.dblClick(archer)

  expect(command).toHaveBeenCalledWith(42, 1)
  expect(archer.getAttribute('aria-pressed')).toBe('true')

  hall.reset()
})

it('handles FR/EN button states, resize row heights, scroll preservation and missing units', () => {
  const { app, panel, hall } = setupHall(null)

  localeSession.language = 'fr'
  hall.update(makeState({ turn: false }))

  expect(button(panel, 'Disponible à ton tour').disabled).toBe(true)

  const list = rosterList(panel)

  Object.defineProperty(list, 'clientHeight', {
    value: 400,
    configurable: true,
  })
  list.firstElementChild.getBoundingClientRect = () => ({ height: 180 })
  resizeCallback?.()

  expect(list.dataset.visibleRows).toBe('2')

  app.getBoundingClientRect = () => ({ width: 844, height: 390 })
  list.scrollTop = 90
  reportScroll(list)
  resizeCallback?.()

  expect(list.dataset.visibleRows).toBe('1')

  hall.rememberScroll()
  hall.update(makeState({ armies: [{ slots: [{ id: 99 }] }] }))

  expect(button(panel, 'Garnison pleine').disabled).toBe(true)

  hall.update(makeState())
  hall.focusUnit(3)

  expect(button(panel, 'Stock épuisé').disabled).toBe(true)

  hall.update(makeState({ resources: [0, 0, 0, 0, 0, 0, 0] }))
  hall.focusUnit(1)

  expect(button(panel, 'Ressources insuffisantes').disabled).toBe(true)

  hall.focusUnit(2)

  expect(button(panel, 'Bâtiment requis').disabled).toBe(true)

  hall.reset()
})

it('handles EN button states, empty height/list resize guards and empty rosters', () => {
  const { panel, hall } = setupHall(null)

  localeSession.language = 'en'
  hall.update(makeState())
  hall.focusUnit(2)

  expect(button(panel, 'Dwelling required').disabled).toBe(true)

  hall.update(makeState({ turn: false }))
  hall.focusUnit(1)

  expect(button(panel, 'Available on your turn').disabled).toBe(true)

  hall.update(makeState({ armies: [{ slots: [{ id: 99 }] }] }))

  expect(button(panel, 'Garrison full').disabled).toBe(true)

  hall.update(makeState())
  hall.focusUnit(3)

  expect(button(panel, 'Sold out').disabled).toBe(true)

  hall.update(makeState({ resources: [0, 0, 0, 0, 0, 0, 0] }))
  hall.focusUnit(1)

  expect(button(panel, 'Not enough resources').disabled).toBe(true)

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

  const freshList = rosterList(panel)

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
