import { findBrowserModuleFile } from '../../scripts/browser-module-resolution.mts'
import { extname } from 'node:path'
import { silenceTestAudio } from './silent-audio.mjs'
import { snapshots } from './mobile-variant-scenarios.mjs'

import type { Page } from 'playwright'
import type { MobileVariantFixture } from './mobile-variant-fixture.types.mts'

const type: Readonly<Record<string, string | undefined>> = {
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

function fixture(kind: string, locale: string): string {
  const sheets = [
    'mobile',
    'battle-result',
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
      const fixtureKind = ${JSON.stringify(kind)}
      const states = ${JSON.stringify(snapshots(kind, locale))}
      if (fixtureKind === 'multiplayer') {
        window.goonkOnlineConfigured = true
        window.goonkHostedAlerts = { endpoint: 'https://hosted.example.invalid' }
      }
      if (fixtureKind === 'strategic-battle') {
        const canvas = document.getElementById('canvas')
        const context = canvas.getContext('2d')
        context.fillStyle = '#455137'
        context.fillRect(0, 0, 800, 600)
        context.fillStyle = '#815842'
        context.fillRect(330, 0, 140, 600)
      }
      const receive = (next) => dispatchEvent(new CustomEvent('goonk-state', {detail:next}))
      addEventListener('goonk-mobile-mounted', () => receive(states.initial), {once:true})
      window.Module = {
        _vcmiOnlineRoomAction(){}, _vcmiMobileEnable(){}, _vcmiMobilePointer(){},
        _vcmiMobileCommand(...args) {
          if (![75, 95, 53].includes(args[0])) return
          fetch('/engine/acknowledge',{method:'POST',body:JSON.stringify(args)})
            .then((response) => response.json())
            .then((ack) => {if (ack.accepted && states.acknowledged) receive(states.acknowledged)})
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
): Promise<MobileVariantFixture> {
  await silenceTestAudio(page)
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.text().includes('Translation catalogue unavailable'))
      errors.push(message.text())
  })
  const calls: unknown[] = []
  let acknowledge: (() => void) | undefined
  const ack = new Promise<void>((complete) => {
    acknowledge = complete
  })
  await page.route('**/*', async (route) => {
    const { pathname } = new URL(route.request().url())
    if (pathname === '/fixture') {
      return route.fulfill({
        contentType: 'text/html',
        body: fixture(kind, locale),
      })
    }
    if (pathname === '/engine/acknowledge') {
      calls.push(route.request().postDataJSON())
      if (kind !== 'strategic-battle') await ack
      return route.fulfill({ json: { accepted: true } })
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
  return { acknowledge, calls, errors }
}
