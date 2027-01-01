import {
  chromium,
  expect,
  webkit,
} from '../../tests/quality/node_modules/playwright/test.mjs'
import { screenCases, stateFor } from './material-screen-cases.mjs'
import { openShell } from './shell-fixture.mjs'
import { silenceTestAudio } from './silent-audio.mts'

import type { Page, ViewportSize } from 'playwright-core'
import type { RoomWording } from './online-room-rail-e2e.types.mts'

const wording: Record<string, RoomWording> = {
  fr: {
    more: 'Autres actions',
    classic: 'Vue classique',
    views: {
      'online-browser': ['Salons et invitations', 'Créer une partie'],
      'online-create': ['Créer un salon', 'Créer le salon'],
      'online-preview': ['Rejoindre un salon', 'Rejoindre'],
      'online-match': ['Ton salon', 'Commencer'],
    },
  },
  en: {
    more: 'More actions',
    classic: 'Classic view',
    views: {
      'online-browser': ['Rooms and invitations', 'Create game'],
      'online-create': ['Create a room', 'Create room'],
      'online-preview': ['Join a room', 'Join room'],
      'online-match': ['Your room', 'Start game'],
    },
  },
}
const sizes = [
  { width: 568, height: 280 },
  { width: 667, height: 320 },
  { width: 716, height: 279 },
  { width: 844, height: 390 },
  { width: 1180, height: 820 },
  { width: 390, height: 844 },
]

const caseState = (screen: string) =>
  stateFor(screenCases.find(([title]) => title === screen))

async function expectWholeActions(
  page: Page,
  words: RoomWording,
  screen: string,
  viewport: ViewportSize,
  place: string,
): Promise<void> {
  if (words.views[screen] === undefined) {
    throw new Error('Missing room wording')
  }

  const [heading, action] = words.views[screen]
  const lobby = page.getByRole('region', { name: heading, exact: true })
  const title = lobby.getByRole('heading', { name: heading, exact: true })
  const main = lobby.getByRole('button', { name: action, exact: true })
  const more = lobby.getByRole('button', { name: words.more, exact: true })
  const account = lobby.getByText('Sylvia', { exact: true }).first()
  for (const control of [main, more])
    await expect(control, place).toBeInViewport({ ratio: 1 })

  await expect(async () => {
    const [first, second, above, name] = [
      await main.boundingBox(),
      await more.boundingBox(),
      await title.boundingBox(),
      await account.boundingBox(),
    ]
    if (first === null || second === null) {
      throw new Error('Missing action bounds')
    }

    for (const box of [first, second])
      expect(Math.round(box.height), place).toBe(48)

    if (viewport.width < viewport.height) return

    if (above === null) {
      throw new Error('Missing heading bounds')
    }

    expect(first.y, place).toBeGreaterThanOrEqual(above.y + above.height)
    if (name === null) {
      throw new Error('Missing account bounds')
    }

    expect(first.y, place).toBeGreaterThanOrEqual(name.y + name.height)
    expect(second.y, place).toBeGreaterThanOrEqual(first.y + first.height)
  }).toPass({ timeout: 5000 })
  await main.click({ trial: true, position: { x: 24, y: 2 } })
  await more.tap()
  const classic = page.getByRole('menuitem', { name: words.classic })
  await expect(classic, place).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(classic, place).toBeHidden()
}

let failures = 0
for (const [engineName, engine] of Object.entries({ chromium, webkit })) {
  const browser = await engine.launch({ headless: true })
  try {
    for (const language of ['fr', 'en']) {
      const page = await browser.newPage({ hasTouch: true })
      page.setDefaultTimeout(10000)
      await silenceTestAudio(page)
      const show = await openShell(page, screenCases, language)
      const words = wording[language]
      if (words === undefined) {
        throw new Error('Missing room language')
      }

      for (const viewport of sizes)
        for (const screen of Object.keys(words.views)) {
          const size = `${viewport.width}x${viewport.height}`
          const place = `${engineName} ${language} ${screen} ${size}`
          await page.setViewportSize(viewport)
          await show(caseState('map'))
          await show(caseState(screen))
          try {
            await expectWholeActions(page, words, screen, viewport, place)
          } catch (error) {
            failures += 1
            if (!(error instanceof Error)) {
              throw new Error('Unknown room error')
            }

            console.error(`FAIL ${place}\n${error.message}`)
          }
        }

      await page.close()
      console.log(`DONE ${engineName} ${language}`)
    }
  } finally {
    await browser.close()
  }
}

if (failures) throw new Error(`${failures} online room layouts failed`)

console.log('PASS online room actions stay whole at every size')
