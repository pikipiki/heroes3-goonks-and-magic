import { screen, within } from 'storybook/test'
import { afterEach, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { mobileShell } from './battle-player-fixtures.mjs'
import { announceDocumentReady } from './browser-signal-fixtures.mts'
import { installMobileEnv } from './mobile-fixtures.mjs'

let environment: ReturnType<typeof installMobileEnv>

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
    Promise.withResolvers<void>()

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
  announceDocumentReady()

  const action = (name: string) =>
    within(mobileShell()).queryByRole('button', { name })

  const start = action('Nouvelle aventure')

  expect(mounted).toHaveBeenCalledOnce()

  if (!(start instanceof HTMLButtonElement)) {
    throw new Error('Expected fixture element')
  }

  expect(start.disabled).toBe(false)

  finishLoading()
  await assetsReady

  const menu = start.closest('.mobile-menu')

  if (!(menu instanceof HTMLElement)) {
    throw new Error('Missing mobile menu')
  }

  expect(menu.style.getPropertyValue('--welcome-image')).toBe('')

  const domFixtureElement1 = action('Charger une partie')

  if (!(domFixtureElement1 instanceof HTMLButtonElement)) {
    throw new Error('Expected fixture element')
  }

  expect(domFixtureElement1.disabled).toBe(false)
})
