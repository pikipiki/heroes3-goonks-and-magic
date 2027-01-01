import { findBrowserModuleFile } from '../../scripts/browser-module-resolution.mts'
import { extname } from 'node:path'
import { silenceTestAudio } from './silent-audio.mts'

import { required } from '../../src/browser/required-value.mts'
import type { Page } from 'playwright-core'
import type {
  ArtifactOutcome,
  ExchangeBridge,
  ExchangeSnapshots,
  ExchangeState,
  ExchangeHero,
} from './artifact-transfer-fixture.types.mts'

const origin = 'http://localhost'
export const words = {
  fr: {
    item: 'Hache du centaure',
    blocker: 'Bouclier du nain',
    destination: 'Christian, Déposer dans le sac',
    confirm: 'Confirmer le transfert',
    pending: 'Transfert en cours…',
    reset: 'Désélection',
    refused: 'Transfert non confirmé. Réessaie.',
    confirmed: 'Transfert terminé.',
  },
  en: {
    item: 'Centaur Axe',
    blocker: 'Dwarf Shield',
    destination: 'Christian, Place in backpack',
    confirm: 'Confirm transfer',
    pending: 'Transferring…',
    reset: 'Deselect',
    refused: 'Transfer not confirmed. Retry.',
    confirmed: 'Transfer complete.',
  },
}
const sourceSlot = { slot: 3, backpack: false }
const destinationSlot = { slot: 19, backpack: true }
const blockingSlot = { slot: 4, backpack: false, id: 501, icon: 13 }
const army = {
  needsLastStack: true,
  slots: [{ id: 1, name: 'Pikeman', count: 6 }],
}
export const request = [92, 0, 3, 19, 111, -1]

function snapshots(names: typeof words.fr): ExchangeSnapshots {
  const item = {
    ...sourceSlot,
    id: 111,
    icon: 7,
    name: names.item,
    destinations: [19],
  }
  const blocker = { ...blockingSlot, name: names.blocker }
  const source = {
    id: 21,
    name: 'Sylvia',
    owned: true,
    army,
    slots: [item, destinationSlot],
  }
  const destination = {
    id: 24,
    name: 'Christian',
    owned: false,
    army,
    slots: [blocker, destinationSlot],
  }

  const state: (heroes: ExchangeHero[]) => ExchangeState = (heroes) => ({
    mode: 'hero-exchange',
    turn: true,
    heroExchange: { heroes },
  })

  return {
    initial: state([source, destination]),
    refused: state([
      { ...source, army: { ...army, slots: [{ ...army.slots[0], count: 7 }] } },
      destination,
    ]),
    confirmed: state([
      { ...source, slots: [sourceSlot, destinationSlot] },
      {
        ...destination,
        slots: [
          blocker,
          { ...destinationSlot, id: item.id, icon: item.icon, name: item.name },
          { slot: 20, backpack: true },
        ],
      },
    ]),
  }
}

const fileTypes: Record<string, string> = {
  '.mjs': 'text/javascript',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
}

function fixture(locale: keyof typeof words): string {
  const sheets = [
    'mobile',
    'battle-result',
    'game-menu',
    'h3-theme',
    'session-recovery',
    'mobile-upgrade',
    'hero-exchange',
  ]
    .map((name) => `<link rel="stylesheet" href="/web/${name}.css">`)
    .join('')

  return `<!doctype html><html lang="${locale}">
    <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
    ${sheets}<canvas id="canvas" width="800" height="600"></canvas>
    <script>
      const states = ${JSON.stringify(snapshots(words[locale]))}
      const receive = (next) => dispatchEvent(new CustomEvent('goonk-state', {detail:next}))
      addEventListener('goonk-mobile-mounted', () => receive(states.initial), {once:true})
      window.Module = {
        _vcmiOnlineRoomAction(){}, _vcmiMobileEnable(){}, _vcmiMobilePointer(){},
        _vcmiMobileCommand(...args) {
          if (args[0] !== 92) return
          fetch('/engine/acknowledge',{method:'POST',body:JSON.stringify(args)})
            .then((response) => response.json())
            .then((ack) => {if (states[ack.result]) receive(states[ack.result])})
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
  locale: keyof typeof words,
): Promise<ExchangeBridge> {
  await silenceTestAudio(page)
  await page.clock.install()
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  const requests: unknown[] = []
  const responses: ((result: ArtifactOutcome) => void)[] = []

  const acknowledge: (result: ArtifactOutcome) => void = (result) =>
    required(responses.shift(), 'pending exchange response')(result)

  await page.route('**/*', async (route) => {
    const { pathname } = new URL(route.request().url())
    if (pathname === '/fixture') {
      return route.fulfill({ contentType: 'text/html', body: fixture(locale) })
    }

    if (pathname === '/engine/acknowledge') {
      requests.push(route.request().postDataJSON())
      const result = await new Promise<ArtifactOutcome>((complete) =>
        responses.push(complete),
      )

      return route.fulfill({ json: { result } })
    }

    const mime = fileTypes[extname(pathname)]
    if (!pathname.startsWith('/web/') || !mime)
      return route.fulfill({ status: 404 })

    return route.fulfill({
      contentType: mime,
      path: findBrowserModuleFile(source, pathname.slice(1)),
    })
  })
  await page.goto(origin + '/fixture?mobile=1')

  return { acknowledge, requests, errors }
}
