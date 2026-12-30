import { findBrowserModuleFile } from '../../scripts/browser-module-resolution.mts'
import assert from 'node:assert/strict'
import path from 'node:path'

import type { Page, Route } from 'playwright'
import type { RelayRequest } from './hosted-alert-ack-fixture.types.mts'

export const origin = 'http://localhost'
export const endpoint = origin + '/relay'
export const subscription = {
  endpoint: 'https://push.example.test/consented',
  keys: { p256dh: 'mock', auth: 'fixture' },
}
const matchId = '11111111-2222-3333-4444-555555555555'
const token = 'ABCD1234EFGH'

function fixture(language: string): string {
  return `<!doctype html><html lang="${language}">
  <meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <link rel="stylesheet" href="/web/mobile.css"><link rel="stylesheet" href="/web/game-menu.css"><link rel="stylesheet" href="/web/h3-theme.css">
  <dialog open id="game-menu" data-page="hosted-match" aria-label="Hosted game"><main aria-label="Hosted fixture" id="hosted-purpose" class="game-menu-body"></main></dialog>
  <script type="module">
    import { mountHostedTurnNotifications } from '/web/hosted-turn-notifications.mjs'
    import { setLanguage } from '/web/i18n.mjs'
    import { protectMenuButtons } from '/web/menu-press.mjs'
    setLanguage(${JSON.stringify(language)})
    const endpoint = ${JSON.stringify(endpoint)}, matchId = ${JSON.stringify(matchId)}, token = ${JSON.stringify(token)}
    const seat = { endpoint, matchId, token, name: 'Dragon Pass', players: 2 }
    localStorage.setItem('heroes-goonk.hosted-seat', JSON.stringify([seat]))
    const registration = {
      active: true,
      pushManager: { subscribe: async (options) => {
        if (!options.userVisibleOnly || Array.from(options.applicationServerKey).join(',') !== '1,2,3') throw Error('Unexpected push options')
        return { toJSON: () => (${JSON.stringify(subscription)}) }
      } },
    }
    Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: { getRegistration: async () => registration, ready: Promise.resolve(registration) } })
    Object.defineProperty(window, 'Notification', { configurable: true, value: { permission: 'granted' } })
    const menu = document.getElementById('game-menu')
    const hosted = mountHostedTurnNotifications(document.getElementById('hosted-purpose'), { endpoint, publicKey: 'AQID' }, () => ${JSON.stringify(language)}, () => menu.close())
    protectMenuButtons(menu, hosted.activate, { nativeClick: true })
  </script></html>`
}

async function answerRelay(
  route: Route,
  release: Promise<unknown>,
  requests: RelayRequest[],
): Promise<void> {
  const request = route.request()
  assert.equal(request.headers().authorization, 'Bearer ' + token)
  if (request.method() === 'PUT') {
    requests.push({ method: 'PUT', body: request.postDataJSON() })
    await release
    return route.fulfill({ json: {} })
  }
  assert.equal(request.method(), 'GET')
  const preview = new URL(request.url()).searchParams.has('preview')
  return route.fulfill({
    json: preview
      ? {
          matchId,
          players: 2,
          connectedPlayers: 0,
          computerPlayers: 0,
          canDelete: true,
          isHost: true,
        }
      : { matchId, alertsEnabled: false },
  })
}

export async function serveHostedGame(
  page: Page,
  language: string,
  source: string,
  release: Promise<unknown>,
): Promise<RelayRequest[]> {
  const requests: RelayRequest[] = []
  const webRoot = path.resolve(source, 'web')
  await page.route(origin + '/**', async (route) => {
    const { pathname } = new URL(route.request().url())
    if (pathname === '/')
      return route.fulfill({
        contentType: 'text/html',
        body: fixture(language),
      })
    if (pathname === '/relay') return answerRelay(route, release, requests)
    const filename = path.resolve(webRoot, '.' + pathname.slice(4))
    if (
      !pathname.startsWith('/web/') ||
      !filename.startsWith(webRoot + path.sep)
    )
      return route.abort()
    const servedFile = findBrowserModuleFile(source, pathname.slice(1))

    return route.fulfill({ path: servedFile }).catch(() => route.abort())
  })
  return requests
}
