import { findBrowserModuleFile } from '../../scripts/browser-module-resolution.mts'
import { extname } from 'node:path'
import { silenceTestAudio } from './silent-audio.mjs'

import type { Page } from 'playwright-core'
import type { CastleBridge } from './hosted-castles-proof-scenarios.types.mts'

const mimeTypes: Record<string, string> = {
  '.mjs': 'text/javascript',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.json': 'application/json',
}
const factions = [
  { id: 0, key: 'core:castle', name: 'Castle' },
  { id: 1, key: 'core:rampart', name: 'Rampart' },
]
export const scenario = 'Maps/Dragon Pass'
const catalogue = {
  scenarios: [
    {
      id: scenario,
      name: 'Dragon Pass',
      players: 2,
      width: 36,
      height: 36,
      castles: [factions, factions],
      seats: [
        { color: 0, human: true, computer: false },
        { color: 1, human: true, computer: true },
      ],
    },
  ],
  turnMinutes: [0, 1],
}

function fixture(locale: string): string {
  const sheets = [
    'mobile',
    'game-menu',
    'h3-theme',
    'session-recovery',
    'mobile-upgrade',
    'online-lobby',
  ]
    .map((name) => `<link rel="stylesheet" href="/web/${name}.css">`)
    .join('')

  return `<!doctype html><html lang="${locale}">
    <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
    ${sheets}<canvas id="canvas" width="800" height="600"></canvas>
    <script>
      window.goonkHostedAlerts = { endpoint:'/relay', poolEndpoint:'http://localhost/relay', publicKey:'AA' }
      window.Module = { _vcmiMobileEnable(){}, _vcmiMobileCommand(){} }
      addEventListener('goonk-mobile-mounted', () => {
        queueMicrotask(() => dispatchEvent(new CustomEvent('goonk-state', {detail:{mode:'menu'}})))
      }, {once:true})
    </script><script type="module">
      import {setLanguage} from '/web/i18n.mjs'
      setLanguage(${JSON.stringify(locale)})
      await import('/web/game-menu.mjs')
      await import('/web/mobile.mjs')
    </script></html>`
}

export async function setup(
  page: Page,
  source: string,
  locale: string,
): Promise<CastleBridge & { readonly errors: readonly string[] }> {
  await silenceTestAudio(page)
  const errors: string[] = []
  const queries: [string | null, string | null][] = []
  const requests: unknown[] = []
  const requestsIds: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('response', (response) => {
    if (
      response.status() >= 400 &&
      response.request().resourceType() === 'script'
    ) {
      errors.push(response.status() + ' ' + new URL(response.url()).pathname)
    }
  })
  page.on('console', (message) => {
    if (message.text().includes('Translation catalogue unavailable'))
      errors.push(message.text())
  })
  let acknowledge: (() => void) | undefined
  const ack = new Promise<void>((complete) => {
    acknowledge = complete
  })
  await page.route('**/*', async (route) => {
    const { pathname, searchParams, hostname } = new URL(route.request().url())
    if (hostname !== 'localhost') return route.abort()

    if (pathname === '/fixture') {
      return route.fulfill({ contentType: 'text/html', body: fixture(locale) })
    }

    if (pathname === '/opfs-worker.js') {
      return route.fulfill({
        contentType: 'text/javascript',
        body: 'export const opfsList=async()=>({}),opfsUnlink=async()=>{},opfsFlush=async()=>{};',
      })
    }

    if (pathname === '/hosted/matches' && route.request().method() === 'GET') {
      queries.push([searchParams.get('players'), searchParams.get('mixed')])

      return route.fulfill({ json: catalogue })
    }

    if (pathname === '/hosted/matches' && route.request().method() === 'POST') {
      const payload: unknown = route.request().postDataJSON()
      if (payload === null || typeof payload !== 'object') {
        throw new Error('Expected hosted settings')
      }

      if (!('requestId' in payload)) {
        throw new Error('Missing request identifier')
      }

      const { requestId, ...settings } = payload
      if (typeof requestId !== 'string') {
        throw new Error('Invalid request identifier')
      }

      requests.push(settings)
      requestsIds.push(requestId)
      await ack

      return route.fulfill({
        json: {
          matchId: 'fixture-only',
          hostToken: 'HG' + 'A'.repeat(41),
          roomCode: 'ABCD',
        },
      })
    }

    const mime = mimeTypes[extname(pathname)]
    if (!pathname.startsWith('/web/') || !mime)
      return route.fulfill({ status: 404 })

    return route.fulfill({
      contentType: mime,
      path: findBrowserModuleFile(source, pathname.slice(1)),
    })
  })
  await page.goto('http://localhost/fixture?mobile=1')
  if (acknowledge === undefined) {
    throw new Error('Missing request acknowledgement')
  }

  return { queries, requests, requestsIds, errors, acknowledge }
}
