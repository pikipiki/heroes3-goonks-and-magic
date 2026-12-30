import { afterEach, describe, expect, it, vi } from 'vitest'

const localeSymbol = Symbol.for('heroes-goonk.locale-session')

declare const globalThis: typeof global & { [localeSymbol]?: unknown }

afterEach(() => {
  vi.unstubAllGlobals()
  vi.resetModules()
  delete globalThis[localeSymbol]
})

describe('locale-state', () => {
  it('initializes from localStorage when available and defaults to en on errors or other values', async () => {
    delete globalThis[localeSymbol]
    vi.stubGlobal('localStorage', { getItem: () => 'fr' })

    const frenchModule = await import('../../web/locale-state.mjs')

    expect(frenchModule.getLanguage()).toBe('fr')
    expect(frenchModule.localeSession.redraw()).toBeUndefined()

    vi.resetModules()

    const reusedModule = await import('../../web/locale-state.mjs')

    expect(reusedModule.localeSession).toBe(frenchModule.localeSession)
    expect(reusedModule.getLanguage()).toBe('fr')

    delete globalThis[localeSymbol]
    vi.resetModules()
    vi.stubGlobal('localStorage', { getItem: () => 'de' })

    const englishModule = await import('../../web/locale-state.mjs')

    expect(englishModule.getLanguage()).toBe('en')

    delete globalThis[localeSymbol]
    vi.resetModules()
    vi.stubGlobal('localStorage', {
      getItem() {
        throw new Error('blocked')
      },
    })

    const fallbackModule = await import('../../web/locale-state.mjs')

    expect(fallbackModule.getLanguage()).toBe('en')
  })
})
