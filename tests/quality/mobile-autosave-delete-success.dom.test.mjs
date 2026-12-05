import { afterEach, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { requestMaterialConfirmation } from '../../web/ui/material-components.mjs'
import { installMobileEnv, sendState } from './mobile-fixtures.mjs'

vi.mock(
  import('../../web/ui/material-components.mjs'),
  async (importOriginal) => ({
    ...(await importOriginal()),
    requestMaterialConfirmation: vi.fn(),
  }),
)

let environment

afterEach(() => {
  installScreenComponents().dispose()
  environment?.restore()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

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
  const removeSave = document.querySelector('[data-delete-solo-autosave]')
  removeSave.click()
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
