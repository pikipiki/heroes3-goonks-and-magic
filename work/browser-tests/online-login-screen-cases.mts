import assert from 'node:assert/strict'

import type { ScreenDefinition } from './material-screen-cases.types.mts'
import type { Page } from 'playwright'
import type {} from './material-matrix-globals.d.mts'

const rememberedAccount = {
  mode: 'online-login',
  onlineHasAccount: true,
  onlinePending: false,
}

export const onlineLoginScreenCases = [
  ['login-account', rememberedAccount],
  ['login-pending', { ...rememberedAccount, onlinePending: true }],
  [
    'login-error',
    {
      ...rememberedAccount,
      onlineHasAccount: false,
      onlineStatus: 'Connection unavailable (503)',
    },
  ],
] satisfies ScreenDefinition[]

export async function assertOnlineLoginScreen(
  page: Page,
  screen: string,
  language: 'fr' | 'en',
): Promise<void> {
  const panel = page.locator('.online-login')
  const submit = panel.locator('[type=submit]')
  const close = panel.locator('header [data-close]')
  const pending = screen === 'login-pending'
  assert.equal(await submit.getAttribute('aria-busy'), String(pending))
  assert.equal(await submit.isDisabled(), pending)
  assert.equal(await close.isDisabled(), pending)
  const labels =
    language === 'fr'
      ? { idle: 'Se connecter', pending: 'Connexion…' }
      : { idle: 'Connect', pending: 'Connecting…' }
  assert.equal(await submit.innerText(), pending ? labels.pending : labels.idle)
  const playerName = panel.locator('[data-online-name]')
  assert.equal(await playerName.isVisible(), screen === 'login-error')
  if (screen === 'login-error') {
    assert.match(await panel.locator('[role=status]').innerText(), /503/)
  }
}

export async function assertOnlineLoginRemount(
  page: Page,
  state: object,
): Promise<void> {
  const panel = page.locator('.online-login')
  const playerName = panel.locator('[data-online-name]')
  await playerName.fill('Player123')
  await page.evaluate((current) => {
    dispatchEvent(
      new CustomEvent('goonk-state', {
        detail: { ...current, onlineHasAccount: true, onlineStatus: '' },
      }),
    )
  }, state)
  await playerName.waitFor({ state: 'detached' })
  const previousClose = await panel
    .locator('header [data-close]')
    .elementHandle()
  await page.evaluate(() => {
    dispatchEvent(new CustomEvent('goonk-state', { detail: { mode: 'menu' } }))
  })
  await panel.waitFor({ state: 'detached' })
  await previousClose.evaluate((button) => {
    if (!(button instanceof HTMLElement)) {
      throw new Error('Missing login control')
    }

    const callsBefore = window.calls.length
    button.click()
    if (window.calls.length !== callsBefore)
      throw new Error('Removed login button sent an engine command')
  })
  await page.evaluate((current) => {
    dispatchEvent(new CustomEvent('goonk-state', { detail: current }))
  }, state)
  await playerName.waitFor({ state: 'visible' })
  assert.equal(await panel.count(), 1)
  assert.equal(await playerName.inputValue(), 'Player123')
}
