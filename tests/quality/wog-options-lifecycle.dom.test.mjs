import { expect, it } from 'vitest'
import { screen, userEvent, within } from 'storybook/test'
import { lobby, mountOptions } from './wog-options-dom-fixture.mjs'

it('preserves a temporary lobby selection and resets it after leaving the lobby', async () => {
  const view = mountOptions()
  const user = userEvent.setup()
  const available = lobby(Array(6).fill(-1))
  const unavailable = { ...available, wogOptionsEditable: false }
  view.options.update(available)
  const firstForm = view.form()
  const following = view.addFollowingSetting()
  const heading = () => screen.getByRole('button', { name: 'Options WoG' })
  await user.click(heading())
  await user.click(
    within(screen.getByRole('group', { name: 'Commanders' })).getByRole(
      'radio',
      { name: 'On', exact: true },
    ),
  )
  expect(view.command).toHaveBeenCalledExactlyOnceWith(109, 0, 1)
  view.options.update(unavailable)
  expect(view.form()).toBeNull()
  expect(view.options.pending).toBe(true)
  view.options.update(available)
  expect(view.form()).not.toBe(firstForm)
  expect(screen.getAllByRole('button')).toEqual([heading(), following])
  expect(heading().getAttribute('aria-expanded')).toBe('true')
  expect(screen.getByRole('status').textContent).toBe('Applying setting…')
  const received = lobby([1, -1, -1, -1, -1, -1])
  view.options.observe(received)
  view.options.update(received)
  expect(view.options.pending).toBe(false)
  expect(screen.getByRole('status').textContent).toBe('Options up to date.')
  view.options.update({ mode: 'map' })
  expect(view.form()).toBeNull()
  view.options.update(available)
  expect(heading().getAttribute('aria-expanded')).toBe('false')
})

it('recreates options after the same preceding panel and after a replaced lobby shell', () => {
  const view = mountOptions()
  const available = lobby(Array(6).fill(-1))
  const preceding = view.addFollowingSetting()
  view.options.update(available)
  view.options.update({ ...available, wogOptionsEditable: false })
  const following = view.addFollowingSetting()
  view.options.update(available)
  const heading = () => screen.getByRole('button', { name: 'Options WoG' })
  expect(screen.getAllByRole('button')).toEqual([
    preceding,
    heading(),
    following,
  ])
  const original = heading()
  view.replaceSettingsShell()
  view.options.update(available)
  expect(heading()).not.toBe(original)
  expect(screen.getAllByRole('button')).toEqual([heading()])
})
