import { screen, userEvent } from 'storybook/test'
import { afterEach, expect, it, vi } from 'vitest'
import { setLanguage } from '../../web/i18n.mjs'
import { createThievesGuildView } from '../../web/thieves-guild-view.mjs'

vi.hoisted(() => {
  if (
    typeof HTMLImageElement !== 'undefined' &&
    !HTMLImageElement.prototype.decode
  ) {
    HTMLImageElement.prototype.decode = () => Promise.resolve()
  }
})

afterEach(() => {
  setLanguage('en')
  document.body.replaceChildren()
})

it('explains an opened radar without any known kingdom or ranking', async () => {
  setLanguage('fr')
  const panel = document.createElement('div')
  panel.dataset.kind = 'thieves-guild'
  document.body.append(panel)
  const guild = createThievesGuildView(panel)
  guild.update(null)

  await userEvent.click(screen.getByText('Radar'))

  expect(screen.getByRole('status').textContent).toBe(
    'Renseignements communs insuffisants : au moins 3 classements connus sont nécessaires.',
  )
  expect(screen.queryByRole('listitem')).toBeNull()
  expect(screen.queryByText('Aucun renseignement disponible.')).toBeNull()

  await userEvent.click(screen.getByText('Détails'))
  expect(screen.getByText('Aucun renseignement disponible.')).toBeTruthy()
  guild.deactivate()
})
