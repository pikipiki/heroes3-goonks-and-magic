import { afterEach, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { installMobileEnv, sendState } from './mobile-fixtures.mjs'

let environment

afterEach(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  installScreenComponents().dispose()
  environment?.restore()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

it('refreshes army portraits after the asset registry becomes available', async () => {
  vi.useFakeTimers()
  environment = installMobileEnv()
  await import('../../web/mobile.mjs')
  vi.stubGlobal('goonkAssetURLs', undefined)

  const hero = { id: 7, name: 'Catherine', owned: true }
  const unit = { id: 1, name: 'Guard', count: 8, icon: 'Guard.pcx' }
  sendState(
    {
      mode: 'hero',
      turn: true,
      heroWindow: hero,
      armies: [{ id: hero.id, slots: [unit] }],
    },
    environment,
  )
  const sheet = document.querySelector('.hero-equipment-page')
  const tab = (section) => sheet.querySelector(`[data-hero-tab="${section}"]`)
  const portrait = () =>
    sheet.querySelector('[data-army-slot="0"] .unit-portrait')
  const nativeImage = () => sheet.querySelector('img[data-native-portrait]')
  const reopenArmy = () => {
    tab('worn').click()
    tab('army').click()
  }
  tab('army').click()
  expect(portrait().getAttribute('aria-label')).toBe('Guard')
  expect(nativeImage()).toBeNull()

  const standard = {
    path: '/sprites/guard.pcx',
    url: '/assets/guard-standard.png',
  }
  window.goonkAssetURLs = [standard]
  reopenArmy()
  expect(nativeImage().getAttribute('src')).toBe(standard.url)
  expect(nativeImage().alt).toBe('Guard')

  const highResolution = {
    path: '/sprites2x/GUARD.PCX',
    url: '/assets/guard-hd.png',
  }
  window.goonkAssetURLs = [standard, highResolution]
  reopenArmy()
  expect(nativeImage().getAttribute('src')).toBe(highResolution.url)
  tab('worn').click()
  const silhouette = sheet.querySelector('.hero-body-figure')
  silhouette.dispatchEvent(new Event('error'))
  expect(sheet.querySelector('.hero-body-figure')).toBe(silhouette)
})
