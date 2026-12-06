import { createUIElement, renderMarkup } from './ui/material-components.mjs'
import { getLanguage } from './locale-state.mjs'
export function gameDate(day) {
  if (!Number.isInteger(day) || day < 1) return null
  const weekday = ((day - 1) % 7) + 1,
    week = (Math.floor((day - 1) / 7) % 4) + 1,
    month = Math.floor((day - 1) / 28) + 1
  return { weekday, week, month, untilNextWeek: 8 - weekday }
}
export const canViewWeeklyRecruits = (state) =>
  ['map', 'town', 'fort'].includes(state.mode)
function mountCalendar(header) {
  const calendar = createUIElement('button')
  calendar.type = 'button'
  calendar.className = 'mobile-calendar'
  calendar.dataset.ui = 'weekly-recruits'
  const date = document.createElement('span')
  const compactDate = document.createElement('span'),
    cue = document.createElement('span')
  compactDate.className = 'calendar-compact'
  cue.className = 'calendar-recruit-cue'
  renderMarkup(
    cue,
    '<span data-recruit-label></span><strong data-recruit-days></strong><span class="calendar-chevron" aria-hidden="true">›</span>',
  )
  const cueLabel = cue.querySelector('[data-recruit-label]'),
    cueDays = cue.querySelector('[data-recruit-days]')
  const location = document.createElement('span')
  location.className = 'calendar-location'
  calendar.append(date, compactDate, cue, location)
  header.append(calendar)
  return { calendar, date, compactDate, cueLabel, cueDays, location }
}

export function createGameCalendar(root) {
  const header = root.querySelector('.mobile-top')
  let mountedCalendar
  return (state, expanded = false) => {
    const value = gameDate(state.day),
      visible =
        !!value &&
        !['menu', 'load', 'lobby', 'campaign', 'connecting', 'battle'].includes(
          state.mode,
        ) &&
        state.resources?.length >= 7
    root.dataset.hasCalendar = String(visible)
    if (!visible) {
      mountedCalendar?.calendar.remove()
      mountedCalendar = undefined
      return
    }
    mountedCalendar ??= mountCalendar(header)
    updateCalendar(mountedCalendar, state, value, expanded)
  }
}

function updateCalendar(mountedCalendar, state, value, expanded) {
  const { calendar, date, compactDate, cueLabel, cueDays, location } =
    mountedCalendar
  const english = getLanguage() === 'en',
    daysLeft = 7 - value.weekday,
    englishDays = daysLeft === 1 ? '1 day left' : `${daysLeft} days left`,
    label = english
      ? `Day ${value.weekday} · Week ${value.week} · Month ${value.month}`
      : `Jour ${value.weekday} · Semaine ${value.week} · Mois ${value.month}`,
    remaining = english
      ? value.weekday === 7
        ? 'Last day of the week'
        : `${englishDays} this week`
      : value.weekday === 7
        ? 'Dernier jour de la semaine'
        : `Encore ${daysLeft} j cette semaine`
  const town = state.mode === 'town' ? state.townName || '' : ''
  calendar.dataset.hasLocation = String(!!town)
  if (location.textContent !== town) location.textContent = town
  const recruits = canViewWeeklyRecruits(state)
  calendar.disabled = !recruits
  if (recruits) {
    calendar.setAttribute('aria-haspopup', 'dialog')
    calendar.setAttribute('aria-expanded', String(expanded))
  } else {
    calendar.removeAttribute('aria-haspopup')
    calendar.removeAttribute('aria-expanded')
  }
  const days = value.untilNextWeek
  Object.assign(calendar.dataset, {
    calendarDay: String(value.weekday),
    calendarWeek: String(value.week),
    calendarMonth: String(value.month),
    recruitDays: String(days),
  })
  const recruitLabel = english
    ? days === 1
      ? 'Recruits in 1 day'
      : `Recruits in ${days} days`
    : days === 1
      ? 'Recrues dans 1 jour'
      : `Recrues dans ${days} jours`
  const status = recruits ? recruitLabel : remaining
  calendar.toggleAttribute('data-recruits-soon', recruits && days === 1)
  if (recruits)
    calendar.setAttribute(
      'aria-label',
      `${town ? town + '. ' : ''}${label}. ${recruitLabel}`,
    )
  else calendar.removeAttribute('aria-label')
  const shortLabel = english ? 'Recruits' : 'Recrues',
    shortDays = english ? `${days}d` : `${days} j`
  if (cueLabel.textContent !== shortLabel) cueLabel.textContent = shortLabel
  if (cueDays.textContent !== shortDays) cueDays.textContent = shortDays
  const compact = english
    ? `${value.weekday}D ${value.week}W ${value.month}M`
    : `${value.weekday}J ${value.week}S ${value.month}M`
  if (date.textContent !== compact) date.textContent = compact
  if (state.mode === 'map') {
    const shortDate = english
      ? `Day ${value.weekday} · W${value.week} · M${value.month}`
      : `Jour ${value.weekday} · S${value.week} · M${value.month}`
    if (compactDate.textContent !== shortDate)
      compactDate.textContent = shortDate
  }
  calendar.title = english
    ? `Game day ${state.day}. ${label}. ${status}.`
    : `Jour ${state.day} de la partie. ${label}. ${status}.`
}
