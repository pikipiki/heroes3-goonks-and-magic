import assert from 'node:assert/strict'

const room = {
  mode: 'online-lobby',
  onlinePage: 'scenario',
  onlineHost: true,
  onlineRoomLimit: 2,
  onlinePlayers: ['Sylvia'],
  onlineAccount: 'Sylvia',
}

export const onlineNoticeScreenCases = [
  ['online-catalogue-loading', { ...room, mapsLoading: true }],
  [
    'online-catalogue-empty',
    { ...room, mapsLoading: false, onlineScenarios: [] },
  ],
  [
    'online-invite-no-matches',
    {
      ...room,
      onlinePage: 'invite',
      onlineInviteCandidates: [{ id: 'guest', name: 'Orrin', invited: false }],
    },
  ],
]

export async function assertOnlineNotice(page, screen, language) {
  const lobby = page.locator('.online-lobby:visible')
  const loading = lobby.locator('[data-online-scenario-loading]')
  const empty = lobby.locator('.lobby-picker-empty')
  const french = language === 'fr'
  if (screen === 'online-catalogue-loading') {
    await loading.waitFor()
    const message = french ? 'Chargement des scénarios…' : 'Loading scenarios…'
    assert.equal(await loading.textContent(), message)
    assert.equal(await empty.isVisible(), false)
    return
  }
  if (screen === 'online-catalogue-empty') {
    await empty.waitFor()
    const message = french
      ? 'Aucune carte ne correspond à ces filtres.'
      : 'No maps match your filters.'
    assert.equal(await empty.textContent(), message)
    assert.equal(await loading.isVisible(), false)
    return
  }

  await lobby.locator('[data-room-id=guest]').waitFor()
  const search = lobby.locator('[data-online-player-search]')
  await search.fill('Mélodia')
  const notice = lobby.locator('[data-no-players]')
  await notice.waitFor()
  const message = french
    ? 'Aucun joueur en ligne ne correspond.'
    : 'No matching players online.'
  assert.equal(await notice.textContent(), message)
  await search.blur()
  assert.equal(await lobby.locator('[data-room-id=guest]').isVisible(), false)
}
