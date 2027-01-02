import assert from 'node:assert/strict'

import type { ScreenDefinition } from './material-screen-cases.types.mts'
import type { Page } from 'playwright'
import type {} from './material-matrix-globals.d.mts'

export const menuLaunchScreenCases = [
  ['menu-launch-opening', { mode: 'menu' }],
  ['menu-launch-retry', { mode: 'menu' }],
] satisfies ScreenDefinition[]

export function finishLaunch(
  previous: { mode: string; launchAction?: 20 | 23 | 47 } | undefined,
  next: { mode: string },
): { mode: string; lobbyReady: boolean }[] {
  if (previous?.mode !== 'connecting') return []

  if (previous.launchAction === undefined) {
    throw new Error('The engine always names the screen it is opening')
  }

  const mode = { 20: 'lobby', 23: 'load', 47: 'campaign' }[
    previous.launchAction
  ]
  if (!mode) throw new Error('The engine always names the screen it is opening')
  return next.mode === mode ? [] : [{ mode, lobbyReady: true }]
}

export async function assertMenuLaunchScreen(
  page: Page,
  screen: string,
): Promise<void> {
  const menu = page.locator('#mobile-app .mobile-menu')
  const start = menu.getByRole('button', {
    name: /^(?:Nouvelle aventure|New adventure)$/u,
  })
  await start.tap()
  await page.evaluate(() => {
    const snapshot = window.goonkMobileState
    window.dispatchEvent(
      new CustomEvent('goonk-state', {
        detail: { ...snapshot, mode: 'connecting', launchAction: 20 },
      }),
    )
  })
  const status = page.locator('.menu-launch-status')
  await status.getByRole('progressbar').waitFor()
  assert.equal(await status.count(), 1)
  assert.equal(
    await menu
      .getByRole('button', { name: /^(?:Charger une partie|Load game)$/u })
      .isVisible(),
    false,
  )
  assert.equal(
    await page.evaluate(() => calls.filter(([action]) => action === 20).length),
    1,
  )

  if (screen === 'menu-launch-retry') {
    await page.evaluate(() => {
      const currentTime = Date.now
      Date.now = () => currentTime() + 26000
    })
    const restart = status.getByRole('button', {
      name: /^(?:Redémarrer et réessayer|Restart and try again)$/u,
    })
    await restart.waitFor()
    assert.equal(await status.getByRole('progressbar').count(), 0)
    assert(await restart.isEnabled())
  }
}
