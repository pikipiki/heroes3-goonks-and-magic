import { afterEach, expect, test, vi } from 'vitest'

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
  vi.resetModules()
})

test('declared visual change only permits the named matching suite', async () => {
  vi.stubEnv('GOONK_VISUAL_CHANGES', 'alpha, beta\n gamma')
  vi.resetModules()

  const { isDeclaredVisualChange, visualExitCode } =
    await import('./visual-changes.mjs')
  const warning = vi.spyOn(console, 'warn').mockImplementation(() => {})

  expect(isDeclaredVisualChange('alpha')).toBe(true)
  expect(isDeclaredVisualChange('beta')).toBe(true)
  expect(isDeclaredVisualChange('gamma')).toBe(true)
  expect(isDeclaredVisualChange('bet')).toBe(false)
  expect(visualExitCode('alpha', 0)).toBe(0)
  expect(visualExitCode('other', 2)).toBe(1)
  expect(warning).not.toHaveBeenCalled()
  expect(visualExitCode('beta', 2)).toBe(0)
  expect(warning).toHaveBeenCalledExactlyOnceWith(
    'Visual change declared for beta: 2 differences kept as a report.',
  )
})

test('without a declaration, a nonzero difference fails', async () => {
  vi.stubEnv('GOONK_VISUAL_CHANGES', undefined)
  vi.resetModules()

  const { isDeclaredVisualChange, visualExitCode } =
    await import('./visual-changes.mjs')

  expect(isDeclaredVisualChange('alpha')).toBe(false)
  expect(visualExitCode('alpha', 3)).toBe(1)
})
