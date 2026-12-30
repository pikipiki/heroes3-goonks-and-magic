import { screen } from 'storybook/test'
import { afterEach, expect, it, vi } from 'vitest'
import { installMobileEnv } from './mobile-fixtures.mts'

let environment: ReturnType<typeof installMobileEnv> | undefined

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
    const shell = [...document.body.children]

    await import('../../web/mobile.mjs')
    vi.advanceTimersByTime(600)

    expect(
      screen.queryByRole('region', { name: 'Heroes Goonk tactile' }),
    ).toBeNull()
    expect([...document.body.children]).toEqual(shell)
    expect(canvas.isConnected).toBe(true)
    expect(document.documentElement.classList.contains('goonk-mobile')).toBe(
      false,
    )
    expect(runtime._vcmiMobileEnable).not.toHaveBeenCalled()
    expect(mobileMounted).not.toHaveBeenCalled()
  } finally {
    window.removeEventListener('goonk-mobile-mounted', mobileMounted)
  }
})
