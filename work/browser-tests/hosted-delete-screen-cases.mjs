import assert from 'node:assert/strict'

const storageKey = 'heroes-goonk.hosted-seat'
const savedGame = {
  endpoint: 'http://localhost/relay',
  matchId: '11111111-2222-3333-4444-555555555555',
  token: 'ABCD1234EFGH',
  name: 'Dragon Pass',
  players: 2,
}
const deleteRoute = `http://localhost/hosted/matches/${savedGame.matchId}`

export const hostedDeleteScreenCases = [
  'hosted-delete-confirm',
  'hosted-delete-pending',
].map((screen) => [screen, { mode: 'menu' }])

export async function assertHostedDeleteScreen(page, screen, language) {
  const french = language === 'fr'
  const menu = page.locator('#game-menu')
  await page.evaluate(
    ({ storageKey, savedGame }) => {
      localStorage.setItem(storageKey, JSON.stringify([savedGame]))
    },
    { storageKey, savedGame },
  )
  const relayRoute = `${savedGame.endpoint}?*`
  await page.unroute(relayRoute)
  await page.route(relayRoute, (route) => {
    assert.equal(route.request().method(), 'GET')
    const parameters = new URL(route.request().url()).searchParams
    return route.fulfill({
      json: parameters.has('preview')
        ? {
            matchId: savedGame.matchId,
            players: 2,
            connectedPlayers: 0,
            computerPlayers: 0,
            canDelete: true,
            isHost: true,
          }
        : { matchId: savedGame.matchId, alertsEnabled: false },
    })
  })
  await page.unroute(deleteRoute)
  await page.route(deleteRoute, () => {})

  await page.locator('[data-open-multiplayer]').press('Enter')
  await page.locator('[data-open-hosted-match]').press('Enter')
  await menu
    .getByRole('button', { name: french ? 'Mes parties (1)' : 'My games (1)' })
    .press('Enter')
  await menu.locator(`[data-saved-id="${savedGame.matchId}"]`).press('Enter')
  await menu
    .getByRole('button', {
      name: french ? 'Gérer cette partie' : 'Manage this game',
    })
    .click()
  const remove = menu.locator('#hosted-saved-panel .hosted-delete:enabled')
  const modal = menu.getByRole('dialog', {
    name: french ? 'Supprimer cette partie ?' : 'Delete this game?',
  })
  const confirm = modal.locator('[data-delete-confirm]')
  const cancel = modal.locator('[data-delete-cancel]')
  await remove.click()
  await modal.getByText(savedGame.name, { exact: true }).waitFor()

  if (screen === 'hosted-delete-confirm') {
    await page.keyboard.press('Escape')
    await modal.waitFor({ state: 'hidden' })
    await remove.click()
    await modal.waitFor()
    assert(await confirm.isEnabled())
    assert(await cancel.isEnabled())
    return
  }

  const [request] = await Promise.all([
    page.waitForRequest(deleteRoute),
    confirm.press('Enter'),
  ])
  assert.equal(request.method(), 'DELETE')
  assert.equal(request.headers().authorization, `Bearer ${savedGame.token}`)
  await modal.locator('[data-delete-confirm]:disabled').waitFor()
  assert.equal(await modal.getAttribute('aria-busy'), 'true')
  assert(await cancel.isDisabled())
  await page.keyboard.press('Escape')
  assert(await modal.isVisible())
  assert.deepEqual(
    await page.evaluate(
      (key) => JSON.parse(localStorage.getItem(key)),
      storageKey,
    ),
    [savedGame],
  )
}
