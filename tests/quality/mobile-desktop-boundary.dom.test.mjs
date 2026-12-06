import { afterEach, expect, it, vi } from 'vitest'
import { installMobileEnv } from './mobile-fixtures.mjs'

let environment

afterEach(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  environment?.restore()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

it('leaves the native canvas in place when the desktop layout is selected', async () => {
  vi.useFakeTimers()
  environment = installMobileEnv()
  const { canvas, runtime } = environment
  vi.stubGlobal('goonkMobileActive', false)
  const mobileMounted = vi.fn()
  window.addEventListener('goonk-mobile-mounted', mobileMounted)
  try {
    await import('../../web/mobile.mjs')
    vi.advanceTimersByTime(600)
    expect(document.querySelector('#mobile-app')).toBeNull()
    expect(document.querySelector('#mobile-viewport')).toBeNull()
    expect(document.querySelector('#canvas')).toBe(canvas)
    expect(document.documentElement.classList.contains('goonk-mobile')).toBe(
      false,
    )
    expect(runtime._vcmiMobileEnable).not.toHaveBeenCalled()
    expect(mobileMounted).not.toHaveBeenCalled()
  } finally {
    window.removeEventListener('goonk-mobile-mounted', mobileMounted)
  }
})
