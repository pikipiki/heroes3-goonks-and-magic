import assert from 'node:assert/strict'
import {
  eventually,
  forEachBrowser,
  openEngineBridge,
  savedLanguage,
  visibleBox,
} from './engine-bridge-fixture.mjs'

import type { Browser, Page, ViewportSize } from 'playwright-core'
import type {} from '../../src/browser/engine-globals.d.mts'

const viewports = [
  { width: 844, height: 390 },
  { width: 390, height: 844 },
]
const wording = {
  en: {
    multiplayer: 'Multiplayer',
    server: 'Dedicated server',
    create: 'Create new game',
    creation: 'Create match and get code',
    close: 'Close',
  },
  fr: {
    multiplayer: 'Multijoueur',
    server: 'Serveur dédié',
    create: 'Créer une partie',
    creation: 'Créer la partie et obtenir le code',
    close: 'Fermer',
  },
}
const places = [0.1, 0.3, 0.5, 0.7, 0.9]

const prepare = (page: Page) =>
  page.addInitScript(() => {
    sessionStorage.setItem('heroes-goonk.storage-failed', 'true')
    window.goonkHostedAlerts = {
      endpoint: 'https://hosted.example.invalid',
      poolEndpoint: 'https://hosted.example.invalid',
      publicKey: 'AA',
    }
    let clicks = 0
    addEventListener(
      'click',
      (event) => {
        if (!event.isTrusted) return
        clicks += 1
        document.title = `${clicks} clicks`
      },
      true,
    )
  })

async function openMenu(
  browser: Browser,
  viewport: ViewportSize,
  language: keyof typeof wording,
): Promise<Page> {
  const context = await browser.newContext({
    viewport,
    hasTouch: true,
    storageState: savedLanguage(language),
  })
  const page = await context.newPage()
  page.setDefaultTimeout(10_000)
  await page.route('https://hosted.example.invalid/**', (route) =>
    route.fulfill({ json: { scenarios: [] } }),
  )
  await prepare(page)
  const bridge = await openEngineBridge(page)
  await bridge.replace({ mode: 'menu', rect: { w: 800, h: 600 } })
  return page
}

async function untilClicked(
  page: Page,
  action: () => Promise<void>,
): Promise<void> {
  const before = await page.title()
  await action()
  await eventually(
    () => page.title(),
    (title) => title !== before,
    'The browser finishes the tap',
  )
}

async function run(
  browser: Browser,
  viewport: ViewportSize,
  language: keyof typeof wording,
): Promise<void> {
  const page = await openMenu(browser, viewport, language)
  const names = wording[language]
  const button = (name: string) =>
    page.getByRole('button', { name, exact: true })
  const dialog = page.getByRole('dialog')
  const opener = button(names.server)
  await untilClicked(page, () => button(names.multiplayer).tap())
  for (const place of places) {
    const box = await visibleBox(opener, 'The dedicated server')
    await untilClicked(page, () =>
      page.touchscreen.tap(box.x + box.width * place, box.y + box.height / 2),
    )
    assert.notEqual(
      await dialog.getAttribute('open'),
      null,
      `One tap at ${place} keeps the panel open`,
    )
    assert(
      await button(names.creation).isHidden(),
      `One tap at ${place} opens nothing else`,
    )
    await dialog.getByRole('button', { name: names.close, exact: true }).tap()
    await dialog.waitFor({ state: 'hidden' })
  }
  await opener.press('Enter')
  await dialog.waitFor()
  await button(names.create).tap()
  await button(names.creation).waitFor()
  await page.context().close()
}

await forEachBrowser(async ({ name, browser }) => {
  for (const viewport of viewports)
    for (const language of ['fr', 'en'] satisfies (keyof typeof wording)[]) {
      const label = `${name} ${viewport.width}x${viewport.height} ${language}`
      await run(browser, viewport, language)
      console.log('PASS', label, 'one tap opens one panel')
    }
})
