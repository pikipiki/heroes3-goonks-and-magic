import { screen, userEvent, within } from 'storybook/test'
import { expect, it } from 'vitest'
import { localeSession } from '../../web/locale-state.mjs'
import { initialChoice, mountLobby } from './lobby-choices-fixtures.mjs'

const pressLikeSafari = (button) => {
  button.addEventListener('mousedown', (event) => event.preventDefault())
  return userEvent.click(button)
}

it('returns to the castle setting when a castle follows a player counter', async () => {
  localeSession.language = 'en'
  mountLobby(
    '<label>Players<select data-custom-players><option value="2">Two</option><option value="3">Three</option><option value="4">Four</option></select></label><label>Castle<select id="mobile-faction-select"><option value="0">Castle</option><option value="1">Tower</option></select></label>',
    {
      ...initialChoice,
      factions: [
        { id: 0, key: 'core:castle' },
        { id: 1, key: 'core:tower' },
      ],
    },
  )
  const increase = screen.getByRole('button', { name: 'Increase Players' })
  const card = screen.getByRole('button', { name: /castle/iu })
  await userEvent.click(increase)
  await pressLikeSafari(card)
  const picker = await screen.findByRole('dialog')
  await pressLikeSafari(within(picker).getByRole('button', { name: /Tower/u }))
  expect(screen.getByRole('combobox', { name: /Castle/u }).value).toBe('1')
  expect(document.activeElement).toBe(card.closest('[data-setting]'))
})
