import { screen, within } from 'storybook/test'
import { afterEach, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { mobileShell } from './battle-player-fixtures.mjs'
import { signalElement } from './dom-signal-fixtures.mjs'
import { installMobileEnv } from './mobile-fixtures.mjs'

let environment

afterEach(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  installScreenComponents().dispose()
  environment?.restore()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

it('mounts after the document is ready even without the optional town backdrop', async () => {
  vi.useFakeTimers()
  environment = installMobileEnv()
  const { promise: assetsReady, resolve: finishLoading } =
    Promise.withResolvers()
  vi.stubGlobal('goonkAssetsReady', assetsReady)
  vi.stubGlobal('goonkAssetURLs', undefined)
  const readiness = vi.spyOn(document, 'readyState', 'get')
  readiness.mockReturnValue('loading')
  const mounted = vi.fn()
  window.addEventListener('goonk-mobile-mounted', mounted, { once: true })

  await import('../../web/mobile.mjs')
  expect(screen.queryByRole('region')).toBeNull()
  expect(mounted).not.toHaveBeenCalled()
  expect(environment.runtime._vcmiMobileEnable).not.toHaveBeenCalled()

  readiness.mockReturnValue('interactive')
  signalElement(document, 'DOMContentLoaded')
  const action = (name) => within(mobileShell()).queryByRole('button', { name })
  const start = action('Nouvelle aventure')
  expect(mounted).toHaveBeenCalledOnce()
  expect(start.dataset.action).toBe('20')

  finishLoading()
  await assetsReady
  const menu = start.closest('.mobile-menu')
  expect(menu.style.getPropertyValue('--welcome-image')).toBe('')
  expect(action('Charger une partie').dataset.action).toBe('23')
})
