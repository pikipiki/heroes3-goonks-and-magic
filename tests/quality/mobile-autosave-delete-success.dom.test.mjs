import { screen } from 'storybook/test'
import { afterEach, expect, it, vi } from 'vitest'
import { requestMaterialConfirmation } from '../../web/ui/material-components.mjs'
import { installMobileEnv, sendState } from './mobile-fixtures.mjs'
import { closeGame } from './mobile-game-fixtures.mjs'
import { gameShell, playerControls } from './mobile-user-fixtures.mjs'

vi.mock(
  import('../../web/ui/material-components.mjs'),
  async (importOriginal) => ({
    ...(await importOriginal()),
    requestMaterialConfirmation: vi.fn(),
  }),
)

let environment

afterEach(() => closeGame(environment))

it('deletes only the selected automatic save before reopening the save picker', async () => {
  vi.useFakeTimers()
  environment = installMobileEnv({ language: 'en' })
  const { runtime } = environment
  const confirmDeletion = Promise.withResolvers()
  vi.mocked(requestMaterialConfirmation).mockReturnValueOnce(
    confirmDeletion.promise,
  )
  const unlink = vi.fn()
  runtime.FS = {
    readdir: vi.fn(() => ['goonk-auto.vsgm1', 'my-campaign.vsgm1']),
    unlink,
  }
  runtime.goonkTemporaryStorage = true
  await import('../../web/mobile.mjs')
  const redirect = vi.fn()
  const startUrl = new URL('https://goonk.example/game.html?new-game=1&lang=en')
  vi.stubGlobal('location', Object.assign(startUrl, { replace: redirect }))

  sendState(
    {
      mode: 'load',
      lobbyReady: true,
      selectedIndex: 0,
      selectedMap: 'goonk-auto',
      maps: [{ index: 0, name: 'goonk-auto', file: 'saves/goonk-auto.vsgm1' }],
    },
    environment,
  )
  const { user } = playerControls(gameShell())
  const removeSave = screen.getByRole('button', { name: /Delete|Supprimer/u })
  await user.click(removeSave)
  expect(requestMaterialConfirmation).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ confirmLabel: 'Delete' }),
  )
  expect(removeSave.disabled).toBe(true)
  expect(unlink).not.toHaveBeenCalled()
  expect(redirect).not.toHaveBeenCalled()

  confirmDeletion.resolve(true)
  await vi.waitFor(() => {
    expect(redirect).toHaveBeenCalledExactlyOnceWith(
      'https://goonk.example/game.html?lang=en&choose-save=1',
    )
  })
  expect(unlink).toHaveBeenCalledExactlyOnceWith(
    '/home/web_user/.local/share/vcmi/Saves/goonk-auto.vsgm1',
  )
  expect(unlink).toHaveBeenCalledBefore(redirect)
})
