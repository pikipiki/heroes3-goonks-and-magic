import { required } from '../../src/browser/required-value.mts'
import { findBrowserModuleFile } from '../../scripts/browser-module-resolution.mts'
import { extname } from 'node:path'
import { silenceTestAudio } from './silent-audio.mts'

import type { Page } from 'playwright-core'

const type: Readonly<Record<string, string>> = {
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
  { id: 0, name: 'Castle', key: 'core:castle' },
  { id: 2, name: 'Tower', key: 'core:tower' },
]
export const initial = {
  mode: 'lobby',
  lobbyReady: true,
  lobbyHumanCount: 1,
  selectedMap: 'Riverlands',
  difficulty: 1,
  selectedFaction: 0,
  factions,
  maps: [
    {
      index: 0,
      name: 'Riverlands',
      width: 144,
      height: 144,
      players: 3,
      castleChoice: true,
      humanSeats: 2,
    },
    {
      index: 1,
      name: 'Moon Road',
      width: 72,
      height: 72,
      players: 4,
      castleChoice: false,
      humanSeats: 2,
      humanCastleChoices: 0,
    },
  ],
  players: [
    { color: 0, name: 'Sylvia', faction: 0, factions, incomePercent: 100 },
    { color: 1, name: 'Kyrre', faction: 2, factions, incomePercent: 100 },
  ],
}

function fixture(kind: string, locale: string): string {
  const sheets = [
    'mobile',
    'game-menu',
    'h3-theme',
    'session-recovery',
    'mobile-upgrade',
  ]
    .map((name) => `<link rel="stylesheet" href="/web/${name}.css">`)
    .join('')

  return `<!doctype html><html lang="${locale}">
    <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
    ${sheets}<canvas id="canvas" width="800" height="600"></canvas>
    <script>
      const initial = ${JSON.stringify(kind === 'choices' ? { mode: 'menu' } : initial)}
      const receive = (next) => dispatchEvent(new CustomEvent('goonk-state', {detail:next}))
      addEventListener('goonk-mobile-mounted', () => receive(initial), {once:true})
      window.Module = {
        _vcmiOnlineRoomAction(){}, _vcmiMobileEnable(){},
        _vcmiMobileCommand(...args) {
          fetch('/engine/command',{method:'POST',body:JSON.stringify(args)})
            .then((response) => response.json())
            .then((ack) => { if (ack) receive(ack) })
        },
      }
    </script><script type="module">
      import {setLanguage} from '/web/i18n.mjs'
      setLanguage(${JSON.stringify(locale)})
      await import('/web/mobile.mjs')
    </script></html>`
}

export async function setup(
  page: Page,
  source: string,
  kind: string,
  locale: string,
) {
  await silenceTestAudio(page)
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.text().includes('Translation catalogue unavailable'))
      errors.push(message.text())
  })
  const commands: unknown[] = []
  const receipts: unknown[] = []
  const replies: Array<(value: unknown) => void> = []
  await page.route('**/*', async (route) => {
    const { pathname } = new URL(route.request().url())
    if (pathname === '/fixture') {
      return route.fulfill({
        contentType: 'text/html',
        body: fixture(kind, locale),
      })
    }

    if (pathname === '/engine/command') {
      const response = new Promise((complete) => replies.push(complete))
      commands.push(route.request().postDataJSON())

      return route.fulfill({ json: await response })
    }

    const mime = type[extname(pathname)]
    if (!pathname.startsWith('/web/') || !mime)
      return route.fulfill({ status: 404 })

    return route.fulfill({
      contentType: mime,
      path: findBrowserModuleFile(source, pathname.slice(1)),
    })
  })
  await page.goto('http://localhost/fixture?mobile=1')

  return {
    commands,
    receipts,
    errors,
    acknowledge(receipt: unknown, state: unknown) {
      receipts.push(receipt)
      required(replies.shift(), 'pending lobby reply')(state)
    },
    close() {
      for (const complete of replies.splice(0)) complete(null)
    },
  }
}
