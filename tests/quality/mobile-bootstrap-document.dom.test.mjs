import { afterEach, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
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
  expect(document.querySelector('#mobile-app')).toBeNull()
  expect(mounted).not.toHaveBeenCalled()
  expect(environment.runtime._vcmiMobileEnable).not.toHaveBeenCalled()

  readiness.mockReturnValue('interactive')
  document.dispatchEvent(new Event('DOMContentLoaded'))
  const menu = document.querySelector('#mobile-app .mobile-menu')
  expect(mounted).toHaveBeenCalledOnce()
  expect(menu.querySelector('[data-action="20"]')).not.toBeNull()

  finishLoading()
  await assetsReady
  expect(menu.style.getPropertyValue('--welcome-image')).toBe('')
  expect(menu.querySelector('[data-action="23"]')).not.toBeNull()
})
