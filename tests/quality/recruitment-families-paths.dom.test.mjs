import { userEvent, within } from 'storybook/test'
import { afterEach, expect, it, vi } from 'vitest'
import {
  createRecruitmentHall,
  recruitmentFamilies,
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
  resizeCallback = null

  if (originalStyleIterator) {
    CSSStyleDeclaration.prototype[Symbol.iterator] = originalStyleIterator
  } else {
    delete CSSStyleDeclaration.prototype[Symbol.iterator]
  }
})

function setupHall() {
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
  const openBuildings = vi.fn()
  const hall = createRecruitmentHall({
    panel,
    command,
    prices: (unit, quantity) => `<span>${quantity}</span>`,
    stats: () => '<dl><dt>Attack</dt><dd>5</dd></dl>',
    openBuildings,
  })

  return { app, panel, command, hall, openBuildings }
}

const archer = {
  id: 1,
  level: 0,
  rank: 0,
  name: 'Archer',
  built: true,
  count: 5,
  cost: [0, 0, 0, 0, 0, 0, 100],
}
const marksman = {
  id: 2,
  level: 0,
  rank: 1,
  name: 'Marksman',
  built: false,
  count: 5,
  requiredBuildingId: 30,
  cost: [0, 0, 0, 0, 0, 0, 150],
}

function makeState(overrides = {}) {
  return {
    turn: true,
    resources: [0, 0, 0, 0, 0, 0, 1000],
    armies: [{ slots: [null] }],
    buildings: [{ id: 30, name: 'Tower' }],
    fortFamilies: [{ level: 0, count: 5, variants: [archer, marksman] }],
    ...overrides,
  }
}

function stubRowGeometry() {
  const originalStyle = window.getComputedStyle

  vi.spyOn(window, 'getComputedStyle').mockImplementation((element) =>
    element.classList?.contains('hall-families')
      ? { rowGap: '0px', paddingTop: '0px', paddingBottom: '0px' }
      : originalStyle(element),
  )

  const originalRect = HTMLElement.prototype.getBoundingClientRect

  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
    function familyRect() {
      if (!this.classList.contains('hall-family')) {
        return originalRect.call(this)
      }

      const rowHeight =
        this.parentElement.style.getPropertyValue('--hall-row-height')

      return { height: parseFloat(rowHeight) || 50 }
    },
  )
}

const BUILD = /^(?:How to unlock|Comment débloquer)/u

const listOf = (panel) =>
  within(panel).getByLabelText('Creature evolution families')

const control = (panel, name) => within(panel).queryByRole('button', { name })

const setHeight = (list, height) =>
  Object.defineProperty(list, 'clientHeight', {
    value: height,
    configurable: true,
  })

it('builds row families without recruits and halls without buildings', async () => {
  const imp = { level: 0, count: 1, id: 5, name: 'Imp' }

  expect(recruitmentFamilies({ fortRows: [imp] })[0].variants).toEqual([imp])

  const { panel, hall, openBuildings } = setupHall()

  hall.update(makeState())
  hall.focusUnit(2)

  const previousHelp = control(panel, BUILD)
  const details = control(panel, 'Details')

  expect(control(panel, 'Dwelling required')).toBeNull()
  expect(previousHelp).not.toBeNull()

  hall.update(makeState({ buildings: undefined }))

  expect(control(panel, BUILD)).toBeNull()
  expect(control(panel, 'Details')).toBe(details)

  await userEvent.click(previousHelp)

  expect(openBuildings).not.toHaveBeenCalled()
  expect(control(panel, 'Dwelling required').disabled).toBe(true)
})

it('keeps the roster position when rows resize and when the hall rebuilds', () => {
  const { app, panel, hall } = setupHall()

  hall.update(makeState())
  stubRowGeometry()

  const list = listOf(panel)

  setHeight(list, 400)
  list.scrollTop = 100
  resizeCallback()

  expect(list.style.getPropertyValue('--hall-row-height')).toBe('200px')
  expect(list.scrollTop).toBe(400)

  setHeight(list, 0)
  app.getBoundingClientRect = () => ({ width: 844, height: 390 })
  resizeCallback()

  expect(list.dataset.visibleRows).toBe('2')

  hall.update(
    makeState({
      fortFamilies: [{ level: 0, count: 5, variants: [archer] }],
    }),
  )

  expect(listOf(panel).scrollTop).toBe(400 * (50 / 200))
})

it('remembers scrolling only while the fort is open', () => {
  const { app, panel, hall } = setupHall()

  hall.update(makeState())
  stubRowGeometry()
  app.dataset.mode = 'map'
  listOf(panel).scrollTop = 60
  reportScroll(listOf(panel))
  panel.innerHTML = ''
  hall.update(makeState())

  expect(listOf(panel).scrollTop).toBe(0)

  app.dataset.mode = 'fort'
  listOf(panel).scrollTop = 70
  reportScroll(listOf(panel))
  panel.innerHTML = ''
  hall.update(makeState())

  expect(listOf(panel).scrollTop).toBe(70)
})

it('keeps a typed quantity and waits for the engine before recruiting again', async () => {
  vi.useFakeTimers()
  localeSession.language = 'fr'

  const { panel, command, hall, openBuildings } = setupHall()

  hall.update(makeState())

  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
  const input = within(panel).getByRole('spinbutton')

  await user.clear(input)
  await user.type(input, '2.7')

  expect(input.value).toBe('2.7')

  const buy = control(panel, 'Recruter 2')

  await user.click(buy)

  expect(command).toHaveBeenCalledWith(61, 0, 1, 2)
  expect(buy.textContent).toBe('Recrutement…')

  hall.update(makeState())

  expect(buy.textContent).toBe('Recrutement…')

  vi.advanceTimersByTime(6000)
  hall.update(makeState())

  expect(buy.textContent).toBe('Recruter 2')

  hall.focusUnit(2)
  await user.click(control(panel, BUILD))

  expect(openBuildings).toHaveBeenCalledWith(30, 'Marksman', 2)
})

it('restores the fort header with a working back button', async () => {
  const { panel, command, hall } = setupHall()

  panel.innerHTML =
    '<header class="creature-view-head"><h2>Fort &amp; co</h2><button data-recruit-all>Recruit all</button></header><div class="hall-return-dock"></div>'
  hall.update(makeState())

  expect(within(panel).getByRole('heading', { name: 'Fort & co' })).toBeTruthy()
  expect(control(panel, 'Recruit all').classList.contains('primary')).toBe(true)

  await userEvent.click(control(panel, 'Back to previous screen'))

  expect(command).toHaveBeenCalledWith(43)
})

it('names the form of a creature sent without its rank', () => {
  const { panel, hall } = setupHall()

  hall.update(
    makeState({
      fortFamilies: undefined,
      fortRows: [{ id: 4, level: 0, name: 'Imp', built: true, count: 1 }],
    }),
  )

  expect(control(panel, 'Imp, form NaN, unlocked')).not.toBeNull()
})

it('keeps the preview of the last creature chosen while a field has the focus', async () => {
  simulateClock()

  const { panel, command, hall } = setupHall()

  hall.update(makeState())

  const input = within(panel).getByRole('spinbutton')

  input.focus()
  await flushAsync(200)

  const marksman = control(panel, 'Marksman, form II, locked')

  marksman.click()

  expect(marksman.getAttribute('aria-pressed')).toBe('true')
  expect(document.activeElement).not.toBe(marksman)

  await flushAsync(319)

  expect(command).not.toHaveBeenCalled()

  await flushAsync(1)

  expect(command).toHaveBeenCalledExactlyOnceWith(60, 0, 2)
})
