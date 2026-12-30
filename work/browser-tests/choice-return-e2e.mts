import assert from 'node:assert/strict'
import {
  eventually,
  forEachBrowser,
  visibleBox,
} from './engine-bridge-fixture.mjs'
import { lobby, openLobby } from './lobby-visual-journey.mjs'

import type { Browser, BrowserContext, Locator } from 'playwright-core'
import type { LobbyJourney } from './lobby-visual-journey.mjs'

const recordPresses = (context: BrowserContext) =>
  context.addInitScript(() => {
    let clicks = 0
    let requests = 0
    const report = () => {
      document.title = `${clicks} clicks, ${requests} fullscreen`
    }
    Object.defineProperty(Document.prototype, 'fullscreenEnabled', {
      get: () => true,
    })
    Element.prototype.requestFullscreen = async () => {
      requests += 1
      report()
    }
    addEventListener(
      'click',
      (event) => {
        if (!event.isTrusted) return
        clicks += 1
        report()
      },
      true,
    )
  })

function sharedPoint(
  first: Awaited<ReturnType<typeof visibleBox>>,
  second: Awaited<ReturnType<typeof visibleBox>>,
): { x: number; y: number } {
  const left = Math.max(first.x, second.x)
  const top = Math.max(first.y, second.y)
  const right = Math.min(first.right, second.right)
  const bottom = Math.min(first.bottom, second.bottom)
  assert(right - left > 8 && bottom - top > 8, 'Both actions share a place')
  return { x: (left + right) / 2, y: (top + bottom) / 2 }
}

async function returnFrom(
  { page, picker, start }: LobbyJourney,
  opener: Locator,
  language: string,
): Promise<void> {
  const press = async (action: () => Promise<void>): Promise<string> => {
    const before = await page.title()
    await action()
    return eventually(
      () => page.title(),
      (title) => title !== before,
      'The browser reports the press',
    )
  }
  const action = await visibleBox(start, 'Start')
  await press(() => opener.tap())
  const back = picker.getByRole('button', {
    name: language === 'fr' ? 'Retour' : 'Back',
    exact: true,
  })
  const place = sharedPoint(await visibleBox(back, 'Back'), action)
  const report = await press(() => page.touchscreen.tap(place.x, place.y))
  await picker.waitFor({ state: 'hidden' })
  assert.match(report, / 0 fullscreen$/, 'Back only goes back')
}

const recordingBrowser: (browser: Browser) => Pick<Browser, 'newContext'> = (
  browser,
) => ({
  async newContext(options): Promise<BrowserContext> {
    const context = await browser.newContext(options)
    await recordPresses(context)
    return context
  },
})

async function run(
  browser: Browser,
  language: string,
  engine: string,
): Promise<void> {
  const journey = await openLobby(recordingBrowser(browser), language)
  const { bridge, maps, own, page, start } = journey
  await bridge.replace({
    ...lobby,
    selectedMap: lobby.maps[0].name,
    selectedFaction: 0,
  })
  await returnFrom(journey, own, language)
  await returnFrom(journey, maps, language)
  await start.press('Enter')
  await eventually(
    () => page.title(),
    (title) => title.endsWith(' 1 fullscreen'),
    'Start fills the screen',
  )
  await page.context().close()
  console.log('PASS', engine, language, 'Back never reaches Start')
}

await forEachBrowser(async ({ name, browser }) => {
  for (const language of ['fr', 'en']) await run(browser, language, name)
})
