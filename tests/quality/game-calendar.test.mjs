import { afterEach, describe, expect, it, vi } from 'vitest'
import { localeSession } from '../../web/locale-state.mjs'
import {
  canViewWeeklyRecruits,
  createGameCalendar,
  gameDate,
} from '../../web/game-calendar.mjs'

vi.mock('../../web/ui/material-components.mjs', () => ({
  createUIElement(tagName) {
    return createMockElement(tagName)
  },
}))

vi.mock('../../web/ui/mui-runtime.mjs', () => ({
  disposeMaterialRoot() {},
  showGameCalendarLabels(target, { compactDate }) {
    const datePart = createMockElement('span')
    const cuePart = createMockElement('span')

    datePart.textContent = compactDate
    cuePart.className = 'calendar-recruit-cue'
    target.children.splice(0, target.children.length)
    target.append(datePart, cuePart)
  },
}))

function createMockElement(tagName) {
  const attributes = new Map()
  const children = []
  const element = {
    tagName: tagName.toUpperCase(),
    type: '',
    className: '',
    hidden: false,
    disabled: false,
    title: '',
    textContent: '',
    innerHTML: '',
    parentElement: null,
    dataset: {},
    children,
    setAttribute: (name, value) => attributes.set(name, value),
    getAttribute: (name) => attributes.get(name),
    removeAttribute: (name) => attributes.delete(name),
    toggleAttribute(name, force) {
      if (force) attributes.set(name, '')
      else attributes.delete(name)

      return Boolean(force)
    },
    append(...nodes) {
      for (const node of nodes) {
        node.remove()
        node.parentElement = element
      }

      children.push(...nodes)
    },
    remove() {
      const owner = element.parentElement

      if (!owner) return

      owner.children.splice(owner.children.indexOf(element), 1)
      element.parentElement = null
    },
    querySelector(selector) {
      if (selector === '.mobile-top') return element.topBar || null

      return null
    },
  }

  return element
}

const fullResources = [10, 5, 10, 5, 5, 5, 10000]

afterEach(() => {
  vi.unstubAllGlobals()
  localeSession.language = 'en'
})

describe('gameDate and canViewWeeklyRecruits', () => {
  it('computes Heroes calendar coordinates and weekly recruit visibility', () => {
    expect(gameDate(0)).toBeNull()
    expect(gameDate(-3)).toBeNull()
    expect(gameDate(1.5)).toBeNull()
    expect(gameDate(1)).toEqual({
      weekday: 1,
      week: 1,
      month: 1,
      untilNextWeek: 7,
    })
    expect(gameDate(7)).toEqual({
      weekday: 7,
      week: 1,
      month: 1,
      untilNextWeek: 1,
    })
    expect(gameDate(29)).toEqual({
      weekday: 1,
      week: 1,
      month: 2,
      untilNextWeek: 7,
    })

    expect(canViewWeeklyRecruits({ mode: 'map' })).toBe(true)
    expect(canViewWeeklyRecruits({ mode: 'town' })).toBe(true)
    expect(canViewWeeklyRecruits({ mode: 'fort' })).toBe(true)
    expect(canViewWeeklyRecruits({ mode: 'hero' })).toBe(false)
    expect(canViewWeeklyRecruits({ mode: 'battle' })).toBe(false)
  })
})

describe('createGameCalendar', () => {
  it('mounts a calendar only when available and formats FR/EN schedules', () => {
    vi.stubGlobal('document', { createElement: createMockElement })

    const root = createMockElement('main')
    const topBar = createMockElement('header')

    root.topBar = topBar

    const updateCalendar = createGameCalendar(root)

    expect(topBar.children).toHaveLength(0)

    updateCalendar({ day: 0, mode: 'map', resources: fullResources })

    expect(topBar.children).toHaveLength(0)
    expect(root.dataset.hasCalendar).toBe('false')

    updateCalendar({ day: 1, mode: 'battle', resources: fullResources })

    expect(topBar.children).toHaveLength(0)

    updateCalendar({ day: 1, mode: 'map', resources: [1, 2] })

    expect(topBar.children).toHaveLength(0)

    localeSession.language = 'fr'

    const mapDayOne = { day: 1, mode: 'map', resources: fullResources }

    updateCalendar(mapDayOne, true)

    const calendar = topBar.children[0]

    expect(calendar.disabled).toBe(false)
    expect(calendar.getAttribute('aria-expanded')).toBe('true')
    expect(calendar.getAttribute('aria-label')).toContain(
      'Recrues dans 7 jours',
    )
    expect(calendar.title).toContain('Jour 1 de la partie')
    expect(calendar.children[0].textContent).toBe('1J 1S 1M')

    updateCalendar(mapDayOne, true)

    expect(topBar.children).toEqual([calendar])

    updateCalendar({
      day: 7,
      mode: 'town',
      townName: 'Goonkville',
      resources: fullResources,
    })

    expect(calendar.dataset.hasLocation).toBe('true')
    expect(calendar.getAttribute('data-recruits-soon')).toBe('')
    expect(calendar.getAttribute('aria-label')).toContain('Goonkville.')
    expect(calendar.getAttribute('aria-label')).toContain('Recrues dans 1 jour')

    updateCalendar({ day: 6, mode: 'town', resources: fullResources })

    expect(calendar.dataset.hasLocation).toBe('false')

    localeSession.language = 'en'
    updateCalendar({ day: 6, mode: 'map', resources: fullResources })

    expect(calendar.children[0].textContent).toBe('6D 1W 1M')
    expect(calendar.children[1].className).toBe('calendar-recruit-cue')

    updateCalendar({ day: 7, mode: 'hero', resources: fullResources })

    expect(calendar.disabled).toBe(true)
    expect(calendar.getAttribute('aria-haspopup')).toBeUndefined()
    expect(calendar.getAttribute('aria-label')).toBeUndefined()
    expect(calendar.title).toContain('Last day of the week')

    updateCalendar({ day: 2, mode: 'fort', resources: fullResources })

    expect(calendar.title).toContain('Recruits in 6 days')

    root.append(calendar)
    updateCalendar({ day: 2, mode: 'battle', resources: fullResources })

    expect(calendar.parentElement).toBeNull()
    expect(root.children).toHaveLength(0)
    expect(root.dataset.hasCalendar).toBe('false')

    updateCalendar(mapDayOne)

    expect(topBar.children).toHaveLength(1)

    const [reopened] = topBar.children

    expect(reopened).not.toBe(calendar)
    expect(reopened.getAttribute('aria-expanded')).toBe('false')
    expect(reopened.getAttribute('aria-label')).toContain('Recruits in 7 days')
  })
})
