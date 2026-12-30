import {
  chromium,
  expect,
  webkit,
} from '../../tests/quality/node_modules/playwright/test.mjs'
import { screenCases, stateFor } from './material-screen-cases.mjs'
import { openShell } from './shell-fixture.mjs'
import { silenceTestAudio } from './silent-audio.mjs'

import type { Browser, Page } from 'playwright'

const wording = {
  fr: { action: '⚔️ Écran d’action', camera: '🎥 Caméra de suivi' },
  en: { action: '⚔️ Action screen', camera: '🎥 Follow camera' },
}
const phones = [
  { width: 320, height: 568 },
  { width: 360, height: 740 },
  { width: 390, height: 844 },
  { width: 430, height: 932 },
]
const singleLine = 20

async function expectLabels(
  page: Page,
  language: keyof typeof wording,
  width: number,
): Promise<void> {
  const context = `${language} ${width}`
  for (const text of Object.values(wording[language])) {
    const label = page.getByText(text, { exact: true })
    await expect(label, context).toBeVisible()
    const box = await label.boundingBox()

    if (box === null) {
      throw new Error('Missing battle view label bounds')
    }

    expect(box.height, `${context}: ${text}`).toBeLessThanOrEqual(singleLine)
    expect(box.x, `${context}: ${text}`).toBeGreaterThanOrEqual(0)
    expect(box.x + box.width, `${context}: ${text}`).toBeLessThanOrEqual(width)
  }
}

async function switchToEnglish(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Menu du jeu', exact: true }).tap()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name: 'Réglages', exact: true }).tap()
  await dialog.getByRole('combobox', { name: 'Langue' }).tap()
  await page.getByRole('option', { name: 'English', exact: true }).tap()
}

async function exerciseLabels(
  browser: Browser,
  viewport: (typeof phones)[number],
): Promise<void> {
  const page = await browser.newPage({ viewport, hasTouch: true })
  await silenceTestAudio(page)
  const show = await openShell(page, screenCases)
  await show(stateFor(screenCases.find(([title]) => title === 'battle')))
  await expectLabels(page, 'fr', viewport.width)
  await switchToEnglish(page)
  await expectLabels(page, 'en', viewport.width)
  await page.close()
}

for (const [engineName, engine] of Object.entries({ chromium, webkit })) {
  const browser = await engine.launch({ headless: true })
  try {
    for (const viewport of phones) await exerciseLabels(browser, viewport)
    console.log(
      `PASS ${engineName}: battle view labels follow the language and stay on one line on ${phones.length} phones`,
    )
  } finally {
    await browser.close()
  }
}
