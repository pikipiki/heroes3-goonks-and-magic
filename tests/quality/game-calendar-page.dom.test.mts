import { afterEach, expect, it } from 'vitest'
import { screen } from 'storybook/test'
import { createGameCalendar } from '../../web/game-calendar.mjs'
import { localeSession } from '../../web/locale-state.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'

const resources = [1, 2, 3, 4, 5, 6, 7]
const language = localeSession.language

afterEach(() => {
  installScreenComponents().dispose()
  document.body.replaceChildren()
  localeSession.language = language
})

it('shows the date once the kingdom resources are known', () => {
  localeSession.language = 'en'

  const root = document.createElement('main')
  const header = document.createElement('header')

  header.className = 'mobile-top'
  root.append(header)
  document.body.append(root)

  const update = createGameCalendar(root)

  update({ mode: 'map', day: 8, resources: null })

  expect(screen.queryByRole('button')).toBeNull()

  update({ mode: 'map', day: 8, resources })

  const name = 'Day 1 · Week 2 · Month 1. Recruits in 7 days'

  expect(screen.getByRole<HTMLButtonElement>('button', { name }).disabled).toBe(
    false,
  )
  expect(screen.getByText('1D 2W 1M')).not.toBeNull()
  expect(screen.getByText('Recruits', { exact: true })).not.toBeNull()
  expect(screen.getByText('7d')).not.toBeNull()
})

it('reports a page without a header instead of losing the calendar', () => {
  const update = createGameCalendar(document.createElement('main'))

  expect(() => update({ mode: 'map', day: 1, resources })).toThrow(TypeError)
})
