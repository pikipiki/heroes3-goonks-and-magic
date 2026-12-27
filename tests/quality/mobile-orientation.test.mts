import { expect, it, vi } from 'vitest'

import { isLandscapeOrientation } from '../../generated/web/mobile-orientation.mjs'

import type { BrowserWindowLike } from '../../src/browser/mobile-orientation.types.mts'

const PORTRAIT_WIDTH = 390
const PORTRAIT_HEIGHT = 844

function readDefaultOrientation(browser: BrowserWindowLike): boolean {
  vi.stubGlobal('window', browser)

  try {
    return isLandscapeOrientation(undefined, PORTRAIT_WIDTH, PORTRAIT_HEIGHT)
  } finally {
    vi.unstubAllGlobals()
  }
}

it('uses physical orientation only for valid mobile user-agent data', () => {
  const reportedScreen = { orientation: { type: 'landscape-primary' } }
  const screenBrowser = { screen: reportedScreen }
  const mobileBrowser = {
    ...screenBrowser,
    navigator: { userAgentData: { mobile: true } },
  }
  const desktopBrowser = {
    ...screenBrowser,
    navigator: { userAgentData: { mobile: false } },
  }
  const emptyReport = { ...screenBrowser, navigator: { userAgentData: {} } }
  const absentReport = { ...screenBrowser, navigator: { userAgentData: null } }

  expect(readDefaultOrientation(mobileBrowser)).toBe(true)
  expect(readDefaultOrientation(desktopBrowser)).toBe(false)
  expect(readDefaultOrientation(emptyReport)).toBe(false)
  expect(readDefaultOrientation(absentReport)).toBe(false)
})
