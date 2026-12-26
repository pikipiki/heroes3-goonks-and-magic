import { getLanguage } from './locale-state.mjs'
import { createUIElement } from './ui/material-components.mjs'
import {
  disposeMaterialRoot,
  showGameCalendarLabels,
} from './ui/mui-runtime.mjs'

import type { GameCalendarLabelsProps } from '../components/layout/GameCalendarLabels/GameCalendarLabels.types.js'

export interface GameDate {
  readonly weekday: number
  readonly week: number
  readonly month: number
  readonly untilNextWeek: number
}

interface CalendarState {
  readonly mode?: string
  readonly day?: unknown
  readonly resources?: readonly unknown[] | null
  readonly townName?: string
}

interface MountedCalendar {
  readonly calendar: HTMLButtonElement
  readonly renderLabels: (labels: GameCalendarLabelsProps) => void
}

interface CalendarText {
  readonly label: string
  readonly remaining: string
  readonly recruits: string
  readonly shortLabel: string
  readonly shortDays: string
  readonly compact: string
  readonly title: (status: string) => string
}

const requiredResources = 7
const recruitModes = new Set<string | undefined>(['map', 'town', 'fort'])
const modesWithoutCalendar = new Set<string | undefined>([
  'menu',
  'load',
  'lobby',
  'campaign',
  'connecting',
  'battle',
])

export function gameDate(day: unknown): GameDate | null {
  if (typeof day !== 'number' || !Number.isInteger(day) || day < 1) return null

  const weekday = ((day - 1) % 7) + 1

  return {
    weekday,
    week: (Math.floor((day - 1) / 7) % 4) + 1,
    month: Math.floor((day - 1) / 28) + 1,
    untilNextWeek: 8 - weekday,
  }
}

export const canViewWeeklyRecruits = (state: {
  readonly mode?: string
}): boolean => recruitModes.has(state.mode)

const showsCalendar = ({ mode, resources }: CalendarState) =>
  !modesWithoutCalendar.has(mode) &&
  !!resources &&
  resources.length >= requiredResources

function requirePart(part: Element | null, name: string) {
  if (!part) throw new TypeError(`Calendar part is missing: ${name}`)

  return part
}

function mountCalendar(header: Element | null): MountedCalendar {
  const parent = requirePart(header, 'header')
  const calendar = createUIElement('button')
  calendar.type = 'button'
  calendar.className = 'mobile-calendar'
  calendar.dataset['ui'] = 'weekly-recruits'
  parent.append(calendar)

  let displayed: GameCalendarLabelsProps | undefined

  function renderLabels(labels: GameCalendarLabelsProps): void {
    const sameDate = displayed?.compactDate === labels.compactDate
    const sameCue =
      displayed?.label === labels.label &&
      displayed.daysLabel === labels.daysLabel

    if (sameDate && sameCue) {
      return
    }

    displayed = labels
    showGameCalendarLabels(calendar, labels)
  }

  return { calendar, renderLabels }
}

export function createGameCalendar(root: HTMLElement) {
  const header = root.querySelector('.mobile-top')
  let mounted: MountedCalendar | undefined

  return (state: CalendarState, expanded = false): void => {
    const value = gameDate(state.day)
    const visible = value !== null && showsCalendar(state)
    root.dataset['hasCalendar'] = String(visible)
    if (!visible) {
      if (mounted) {
        disposeMaterialRoot(mounted.calendar, false)
        mounted.calendar.remove()
        mounted = undefined
      }

      return
    }

    mounted ??= mountCalendar(header)
    updateCalendar(mounted, state, value, expanded)
  }
}

function englishText(value: GameDate, day: unknown): CalendarText {
  const { weekday, week, month, untilNextWeek: days } = value
  const label = `Day ${weekday} · Week ${week} · Month ${month}`
  const daysLeft = 7 - weekday
  const left = daysLeft === 1 ? '1 day left' : `${daysLeft} days left`

  return {
    label,
    remaining: daysLeft ? `${left} this week` : 'Last day of the week',
    recruits: days === 1 ? 'Recruits in 1 day' : `Recruits in ${days} days`,
    shortLabel: 'Recruits',
    shortDays: `${days}d`,
    compact: `${weekday}D ${week}W ${month}M`,
    title: (status) => `Game day ${day}. ${label}. ${status}.`,
  }
}

function frenchText(value: GameDate, day: unknown): CalendarText {
  const { weekday, week, month, untilNextWeek: days } = value
  const label = `Jour ${weekday} · Semaine ${week} · Mois ${month}`
  const daysLeft = 7 - weekday

  return {
    label,
    remaining: daysLeft
      ? `Encore ${daysLeft} j cette semaine`
      : 'Dernier jour de la semaine',
    recruits: days === 1 ? 'Recrues dans 1 jour' : `Recrues dans ${days} jours`,
    shortLabel: 'Recrues',
    shortDays: `${days} j`,
    compact: `${weekday}J ${week}S ${month}M`,
    title: (status) => `Jour ${day} de la partie. ${label}. ${status}.`,
  }
}

function updateRecruitAccess(
  calendar: HTMLButtonElement,
  recruits: boolean,
  expanded: boolean,
) {
  calendar.disabled = !recruits
  if (recruits) {
    calendar.setAttribute('aria-haspopup', 'dialog')
    calendar.setAttribute('aria-expanded', String(expanded))
  } else {
    calendar.removeAttribute('aria-haspopup')
    calendar.removeAttribute('aria-expanded')
  }
}

function updateCalendar(
  { calendar, renderLabels }: MountedCalendar,
  state: CalendarState,
  value: GameDate,
  expanded: boolean,
) {
  const text =
    getLanguage() === 'en'
      ? englishText(value, state.day)
      : frenchText(value, state.day)
  const town = state.mode === 'town' ? state.townName || '' : ''
  const recruits = canViewWeeklyRecruits(state)
  calendar.dataset['hasLocation'] = String(!!town)
  updateRecruitAccess(calendar, recruits, expanded)
  Object.assign(calendar.dataset, {
    calendarDay: String(value.weekday),
    calendarWeek: String(value.week),
    calendarMonth: String(value.month),
    recruitDays: String(value.untilNextWeek),
  })
  calendar.toggleAttribute(
    'data-recruits-soon',
    recruits && value.untilNextWeek === 1,
  )
  const place = town ? `${town}. ` : ''
  if (recruits)
    calendar.setAttribute(
      'aria-label',
      `${place}${text.label}. ${text.recruits}`,
    )
  else calendar.removeAttribute('aria-label')

  renderLabels({
    compactDate: text.compact,
    label: text.shortLabel,
    daysLabel: text.shortDays,
  })
  calendar.title = text.title(recruits ? text.recruits : text.remaining)
}
