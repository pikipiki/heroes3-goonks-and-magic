import { expect, it } from 'vitest'

import { isLandscapeOrientation } from '../../generated/web/mobile-orientation.mjs'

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

  expect(isLandscapeOrientation(mobileBrowser, 390, 844)).toBe(true)
  expect(isLandscapeOrientation(desktopBrowser, 390, 844)).toBe(false)
  expect(isLandscapeOrientation(emptyReport, 390, 844)).toBe(false)
  expect(isLandscapeOrientation(absentReport, 390, 844)).toBe(false)
})
