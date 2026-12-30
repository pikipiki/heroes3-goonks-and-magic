import { describe, expect, it } from 'vitest'
import config from './vitest.storybook.config.mjs'

describe('storybook vitest configuration', () => {
  it('dedupes react and react-dom for a single resolved copy', () => {
    const dedupe = config.resolve?.dedupe

    expect(Array.isArray(dedupe)).toBe(true)
    expect(dedupe).toContain('react')
    expect(dedupe).toContain('react-dom')
  })

  it('runs headless browser tests for chromium and webkit', () => {
    const browser = config.test?.browser

    expect(browser).toBeTypeOf('object')

    if (browser === undefined) {
      throw new Error('Expected fixture value')
    }

    expect(browser.enabled).toBe(true)

    if (browser === undefined) {
      throw new Error('Expected fixture value')
    }

    expect(browser.headless).toBe(true)

    if (browser === undefined) {
      throw new Error('Expected fixture value')
    }

    expect(browser.provider).toBeTruthy()

    const names = (browser.instances ?? []).map((instance) => instance.browser)

    expect(names).toEqual(['chromium', 'webkit'])
    expect(new Set(names).size).toBe(names.length)
  })
})
