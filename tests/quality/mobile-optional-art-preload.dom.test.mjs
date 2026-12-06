import { afterEach, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { installMobileEnv, sendState } from './mobile-fixtures.mjs'

let environment

afterEach(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  vi.restoreAllMocks()
  installScreenComponents().dispose()
  environment?.restore()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

it('keeps the mobile menu and hero sheet usable when their optional art cannot be decoded', async () => {
  vi.useFakeTimers()
  environment = installMobileEnv({ language: 'en' })
  const failedPaths = []
  const magicIcon = new URL(
    '../../web/h3-theme/commander/magic.svg',
    import.meta.url,
  ).href
  const silhouette = new URL(
    '../../web/h3-theme/hero-silhouette.svg',
    import.meta.url,
  ).href
  vi.spyOn(HTMLImageElement.prototype, 'decode').mockImplementation(
    function () {
      if ([magicIcon, silhouette].includes(this.src)) {
        failedPaths.push(this.src)
        return Promise.reject(new Error('Optional art unavailable'))
      }
      return Promise.resolve()
    },
  )
  await import('../../web/mobile.mjs')
  await vi.advanceTimersByTimeAsync(250)
  const root = document.querySelector('#mobile-app')
  expect(failedPaths.sort()).toEqual([magicIcon, silhouette].sort())
  expect(environment.runtime._vcmiMobileEnable).toHaveBeenCalledWith(1)

  sendState(
    { mode: 'hero', turn: true, heroWindow: { id: 7, name: 'Catherine' } },
    environment,
  )
  expect(root.querySelector('.hero-equipment-page h2').textContent).toBe(
    'Catherine',
  )

  sendState({ mode: 'menu' }, environment)
  expect(root.dataset.mode).toBe('menu')
  expect(root.querySelector('.mobile-menu h1').textContent).toContain('Goonk')
  root.querySelector('[data-action="20"]').click()
  expect(
    environment.runtime._vcmiMobileCommand,
  ).toHaveBeenCalledExactlyOnceWith(20, 0, 0, 0, 0, 0)
})
