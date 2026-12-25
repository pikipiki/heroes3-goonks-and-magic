import { screen, userEvent, within } from 'storybook/test'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { orderCodes } from '../../generated/web/engine/order-codes.mjs'
import { setLanguage } from '../../generated/web/i18n.mjs'
import { createRecruitmentHall } from '../../generated/web/recruitment-hall.mjs'
import { reportScroll } from './browser-signal-fixtures.mjs'
import {
  HALBERDIER_ID,
  PALADIN_ID,
  PIKEMAN_ID,
  TOWER_ID,
  creature,
  hallFrame,
  stockOf,
} from './recruitment-fixtures.mts'
import { flushAsync, simulateClock } from './simulated-clock-fixture.mjs'
import type { RecruitmentHall } from '../../src/browser/recruitment-hall.types.mjs'
import type { HallFrame } from './recruitment-fixtures.mts'

const PORTRAIT_SIZE = { width: 390, height: 844 }
const LANDSCAPE_SIZE = { width: 844, height: 390 }
const PICTURE = { width: 1600, height: 1200 }

interface OpenedHall {
  readonly root: HTMLElement
  readonly hall: RecruitmentHall
  readonly user: ReturnType<typeof userEvent.setup>
  readonly show: (extra?: Partial<HallFrame>) => Promise<void>
  readonly leave: (mode: string) => void
}

vi.mock('../../generated/web/goonk-hd-portraits.mjs', () => ({
  hdCreaturePortrait: vi.fn().mockReturnValue(null),
}))

const command = vi.fn()
const openBuildings = vi.fn()
const reportError = vi.fn()
const disconnect = vi.fn()

let resizeList: () => void = () => {}

let opened: OpenedHall | null = null

function sizeRoot(root: HTMLElement, size: typeof PORTRAIT_SIZE): void {
  vi.spyOn(root, 'getBoundingClientRect').mockReturnValue(
    new DOMRect(0, 0, size.width, size.height),
  )
}

function openHall(): OpenedHall {
  const root = document.createElement('div')
  const playArea = document.createElement('div')

  root.id = 'mobile-app'
  playArea.className = 'mobile-play'
  root.append(playArea)
  document.body.replaceChildren(root)
  sizeRoot(root, PORTRAIT_SIZE)

  const hall = createRecruitmentHall({ root, command, openBuildings })
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })

  async function show(extra: Partial<HallFrame> = {}): Promise<void> {
    root.dataset['mode'] = 'fort'
    hall.update(hallFrame(extra))
    await flushAsync(0)
  }

  function leave(mode: string): void {
    root.dataset['mode'] = mode
    hall.update({ mode })
  }

  opened = { root, hall, user, show, leave }

  return opened
}

function roster(): HTMLElement {
  return screen.getByLabelText('Creature evolution families')
}

function giveHeights(list: HTMLElement, height: number): void {
  Object.defineProperty(list, 'clientHeight', {
    configurable: true,
    value: height,
  })

  for (const heading of within(list).getAllByRole('heading', { level: 3 })) {
    const family = heading.closest('section')

    if (family) {
      vi.spyOn(family, 'getBoundingClientRect').mockImplementation(
        () =>
          new DOMRect(
            0,
            0,
            0,
            parseFloat(list.style.getPropertyValue('--hall-row-height')) || 50,
          ),
      )
    }
  }
}

beforeEach(() => {
  simulateClock()
  setLanguage('en')
  vi.clearAllMocks()
  vi.stubGlobal('reportError', reportError)
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
  vi.stubGlobal(
    'ResizeObserver',
    class {
      readonly disconnect = disconnect

      constructor(callback: () => void) {
        resizeList = callback
      }

      observe(): void {
        resizeList()
      }
    },
  )
})

afterEach(() => {
  opened?.leave('menu')
  opened = null
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

it('buys from the shared stock with the native orders', async () => {
  const { user, show } = openHall()

  await show()

  expect(screen.getByText('5 available')).toBeTruthy()
  expect(screen.getByText('1 available')).toBeTruthy()

  await user.click(screen.getByRole('button', { name: 'Max' }))

  const purchase = screen.getByRole('button', { name: 'Recruit 3' })

  await user.click(purchase)
  await user.click(purchase)

  expect(purchase.textContent).toBe('Recruiting…')
  expect(command.mock.calls).toEqual([
    [orderCodes.selectFortCreature, 0, HALBERDIER_ID],
    [orderCodes.recruitCreatures, 0, HALBERDIER_ID, 3],
  ])

  await show(stockOf(2, 1))

  expect(screen.getByRole('button', { name: 'Recruit 2' })).toBe(purchase)
  expect(screen.getByText('2 available')).toBeTruthy()
})

it('releases a purchase the engine never answers on the next frame', async () => {
  const { user, show } = openHall()

  await show()
  await user.click(screen.getByRole('button', { name: 'Recruit 1' }))
  await show()

  expect(screen.getByRole('button', { name: 'Recruiting…' })).toHaveProperty(
    'disabled',
    true,
  )

  await flushAsync(6000)
  await show()

  expect(screen.getByRole('button', { name: 'Recruit 1' })).toHaveProperty(
    'disabled',
    false,
  )
})

it('focuses the form of a creature and leads to its dwelling', async () => {
  const { hall, user, show } = openHall()

  await show()
  hall.focusUnit(PALADIN_ID)
  hall.focusUnit(999)
  await flushAsync(0)

  expect(document.activeElement).toBe(
    screen.getByRole('button', { name: 'Paladin, form III, locked' }),
  )

  await user.click(screen.getByRole('button', { name: /^How to unlock/u }))

  expect(openBuildings).toHaveBeenCalledExactlyOnceWith(
    TOWER_ID,
    'Paladin',
    PALADIN_ID,
  )
})

it('keeps the choice under a creature sheet and forgets it elsewhere', async () => {
  const { hall, show, leave } = openHall()

  await show()
  hall.focusUnit(PIKEMAN_ID)
  leave('creature')

  expect(screen.queryByRole('heading', { level: 2 })).toBeNull()

  await show()

  expect(
    screen.getByRole('button', { name: 'Pikeman, form I, unlocked' }),
  ).toHaveProperty('ariaPressed', 'true')

  leave('town')
  leave('town')
  await show()

  expect(
    screen.getByRole('button', { name: 'Pikeman, form I, unlocked' }),
  ).toHaveProperty('ariaPressed', 'false')
})

it('sizes the rows and comes back to the same place', async () => {
  const { root, user, show, leave } = openHall()

  await show()
  giveHeights(roster(), 400)
  resizeList()

  expect(roster().dataset['visibleRows']).toBe('2')

  roster().scrollTop = 120
  reportScroll(roster())
  sizeRoot(root, LANDSCAPE_SIZE)
  resizeList()

  expect(roster().dataset['visibleRows']).toBe('1')

  await user.click(screen.getByRole('button', { name: 'Details' }))
  leave('creature')

  expect(command).toHaveBeenLastCalledWith(
    orderCodes.inspectCreature,
    HALBERDIER_ID,
  )
  expect(disconnect).toHaveBeenCalledOnce()

  await show()

  expect(roster().scrollTop).toBeGreaterThan(0)

  leave('town')
  await show()

  expect(roster().scrollTop).toBe(0)
})

it('ignores the scroll of a hall that is being left', async () => {
  const { root, show, leave } = openHall()

  await show()
  root.dataset['mode'] = 'creature'
  roster().scrollTop = 60
  reportScroll(roster())
  leave('creature')
  await show()

  expect(roster().scrollTop).toBe(0)
})

it('announces the group recruitment and closes', async () => {
  const { root, user, show } = openHall()
  const recruitAll = vi.fn()

  root.addEventListener('goonk-recruit-all', recruitAll)
  await show()
  await user.click(screen.getByRole('button', { name: 'Recruit all' }))
  await user.click(screen.getByRole('button', { name: 'Close' }))

  expect(recruitAll).toHaveBeenCalledOnce()
  expect(command).toHaveBeenLastCalledWith(orderCodes.closeCreature)
})

it('keeps the last hall when the engine sends an unreadable one', async () => {
  const { hall, show } = openHall()

  await show()
  hall.update({ ...hallFrame(), turn: 'yes' })
  await flushAsync(0)

  expect(screen.getByText('5 available')).toBeTruthy()
  expect(reportError).toHaveBeenCalledOnce()
})

it('lists the native rows of a town without families', async () => {
  const { show } = openHall()

  await show({
    fortFamilies: [],
    fortRows: [creature({ count: 2 })],
    recruits: [creature({ name: 'Swordsman' })],
  })

  expect(
    screen.getByRole('button', { name: 'Swordsman, form I, unlocked' }),
  ).toBeTruthy()
})

it('paints the creatures only while the hall is visible', async () => {
  const { hall, show, leave } = openHall()
  const picture = Object.assign(document.createElement('canvas'), PICTURE)

  expect(hall.paint(picture)).toBe(false)

  await show()

  expect(hall.paint(picture)).toBe(true)

  vi.spyOn(document, 'hidden', 'get').mockReturnValue(true)

  expect(hall.paint(picture)).toBe(true)

  leave('town')

  expect(hall.paint(picture)).toBe(false)
})
