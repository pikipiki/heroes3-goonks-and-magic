import { expect, it, vi } from 'vitest'

const report = vi.hoisted(() => vi.fn(() => 1))
vi.mock('./browser-signals.mjs', () => ({ reportBrowserSignals: report }))

it('fails the lint command when the browser signal reference is exceeded', async () => {
  const exitCode = process.exitCode
  vi.stubEnv('QUALITY_BASE', 'a'.repeat(40))
  try {
    await import('./check-browser-signals.mjs')
    expect(process.exitCode).toBe(1)
    expect(report).toHaveBeenCalledExactlyOnceWith(process.argv, 'a'.repeat(40))
  } finally {
    process.exitCode = exitCode
    vi.unstubAllEnvs()
  }
})
