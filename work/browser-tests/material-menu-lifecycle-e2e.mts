import {
  chromium,
  expect,
  webkit,
} from '../../tests/quality/node_modules/playwright/test.mjs'
import { screenCases, stateFor } from './material-screen-cases.mjs'
import { openShell } from './shell-fixture.mjs'
import { silenceTestAudio } from './silent-audio.mjs'

import type { Browser, Locator, Page } from 'playwright'
import type { MenuLabels } from './material-menu-lifecycle-e2e.types.mts'

const rounds = 8
const labels: Record<string, MenuLabels> = {
  fr: {
    more: 'Autres actions',
    recruitAll: 'Tout recruter',
    pikeman: 'Lancier',
    pikemanDescription: 'Pikeman, forme I, débloquée',
  },
  en: {
    more: 'More actions',
    recruitAll: 'Recruit all',
    pikeman: 'Pikeman',
    pikemanDescription: 'Pikeman, form I, unlocked',
  },
}
const map = stateFor(['map', { mode: 'map' }])
const town = stateFor(['town', { mode: 'town' }])
const hall = stateFor(screenCases.find(([name]) => name === 'hall'))

if (!('fortFamilies' in hall)) {
  throw new Error('Missing recruitment families')
}

const renamedHall = (round: number): typeof hall => ({
  ...hall,
  fortFamilies: hall.fortFamilies.map((family) => ({
    ...family,
    variants: family.variants.map((unit) => ({
      ...unit,
      name: `${unit.name} ${round}`,
    })),
  })),
})

async function closeMenu(page: Page, more: Locator): Promise<void> {
  const menu = page.getByRole('menu')
  await more.tap()
  await expect(menu.getByRole('menuitem').first()).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(menu).toHaveCount(0)
  await expect(more).toHaveCount(1)
}

async function replaceRoster(
  page: Page,
  show: Awaited<ReturnType<typeof openShell>>,
  round: number,
  languageLabels: MenuLabels,
): Promise<void> {
  const { recruitAll, pikeman, pikemanDescription } = languageLabels
  await show(hall)
  const dialog = page.getByRole('dialog')
  const action = dialog.getByRole('button', { name: recruitAll, exact: true })
  const creature = dialog
    .getByRole('button')
    .filter({ has: page.getByText(pikeman, { exact: true }) })
    .nth(round % 3)

  await expect(action).toBeEnabled()
  await expect(creature).toHaveAttribute('aria-description', pikemanDescription)
  await creature.tap()
  await expect(action, 'choosing a creature keeps the action').toHaveCount(1)
  await show(renamedHall(round))
  await expect(action, 'a new roster keeps the action').toHaveCount(1)
  await expect(action).toBeEnabled()
  await show({ ...hall, recruitUnit: { id: 900, count: round } })
  await expect(action, 'a new creature keeps the action').toHaveCount(1)
  await show(map)
  await expect(dialog).toHaveCount(0)
}

async function exerciseCycles(
  browser: Browser,
  viewport: { width: number; height: number },
  language: string,
): Promise<void> {
  const languageLabels = labels[language]

  if (languageLabels === undefined) {
    throw new Error('Missing menu labels')
  }

  const page = await browser.newPage({ viewport, hasTouch: true })
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await silenceTestAudio(page)
  const show = await openShell(page, screenCases, language)
  const trigger = page.getByRole('button', {
    name: languageLabels.more,
    exact: true,
  })
  for (let round = 0; round < rounds; round += 1) {
    await show({ ...town, day: round + 1 })
    await closeMenu(page, trigger)
    await replaceRoster(page, show, round, languageLabels)
  }
  expect(errors).toEqual([])
  await page.close()
}

for (const [name, engine] of Object.entries({ chromium, webkit })) {
  const browser = await engine.launch({ headless: true })
  try {
    for (const language of Object.keys(labels))
      for (const viewport of [
        { width: 360, height: 716 },
        { width: 716, height: 279 },
      ])
        await exerciseCycles(browser, viewport, language)
    console.log(
      `PASS ${name} ${4 * rounds} menu and roster cycles, FR/EN, portrait/landscape, one header action and zero errors`,
    )
  } finally {
    await browser.close()
  }
}
