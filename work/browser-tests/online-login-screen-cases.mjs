import assert from 'node:assert/strict'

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
]

export async function assertOnlineLoginScreen(page, screen, language) {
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
