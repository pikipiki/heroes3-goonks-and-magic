import assert from 'node:assert/strict'

import type { ScreenDefinition } from './material-screen-cases.types.mts'
import type { Page } from 'playwright'
import type {} from './material-matrix-globals.d.mts'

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
] satisfies ScreenDefinition[]

export async function assertOnlineNotice(
  page: Page,
  screen: string,
  language: 'fr' | 'en',
): Promise<void> {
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
  if (process.env.UI_MATRIX_CAPTURE_SOURCE !== 'reference') {
    assert.equal(await lobby.locator('[data-room-id=guest]').count(), 0)
  }
}

export async function assertOnlineLobbyRemount(
  page: Page,
  screenState: object,
): Promise<void> {
  const lobby = page.locator('.online-lobby')
  const fourPlayers = lobby.locator(
    '[data-room-action=limit][data-room-id="4"]',
  )
  await fourPlayers.tap()
  assert.equal(await fourPlayers.getAttribute('aria-pressed'), 'true')
  for (const previousView of ['classic', 'map']) {
    const previousConfirm = await lobby
      .locator('[data-room-action=confirm-room]')
      .elementHandle()
    assert(previousConfirm)
    const orders = await page.evaluate(() => calls.length)
    if (previousView === 'classic') {
      const classic = lobby.locator('[data-room-action=classic]')
      if (!(await classic.isVisible()))
        await lobby.locator('.ui-overflow-trigger').tap()
      await classic.tap()
    } else await publishOnlineState(page, { mode: 'map' })

    await lobby.waitFor({ state: 'detached' })
    await previousConfirm.evaluate((button) => {
      if (!(button instanceof HTMLElement)) {
        throw new Error('Missing lobby control')
      }

      return button.click()
    })
    assert.equal(await page.evaluate(() => calls.length), orders)
    await previousConfirm.dispose()
    await publishOnlineState(page, screenState)
    if (previousView === 'classic') {
      assert.equal(await lobby.count(), 0)
      await page.locator('.mobile-nav [data-ui=online-mobile]').tap()
      assert.equal(await fourPlayers.getAttribute('aria-pressed'), 'true')
    } else {
      assert.equal(await fourPlayers.getAttribute('aria-pressed'), 'false')
    }
    assert.equal(await lobby.count(), 1)
  }
}

async function publishOnlineState(page: Page, detail: object): Promise<void> {
  await page.evaluate(
    (snapshot) =>
      dispatchEvent(new CustomEvent('goonk-state', { detail: snapshot })),
    detail,
  )
}
