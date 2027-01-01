import {
  chromium,
  expect,
  webkit,
} from '../../tests/quality/node_modules/playwright/test.mjs'
import {
  screenCases,
  stateFor,
  supplementalScreenSuites,
} from './material-screen-cases.mjs'
import { openShell } from './shell-fixture.mts'
import { silenceTestAudio } from './silent-audio.mts'

import type { Browser, Locator, Page } from 'playwright'
import type { MatrixState } from './material-screen-cases.mjs'
import type {
  HeaderBounds,
  HeaderViewport,
  HeaderWords,
} from './header-titles-e2e.types.mts'

const wording: Record<string, HeaderWords> = {
  fr: {
    title: 'Campagnes',
    hint: 'Choisis une campagne.',
    empty: 'Aucune campagne compatible n’est installée.',
    menu: 'Menu du jeu',
    close: 'Fermer',
    resources: 'Ressources du royaume',
    intro: 'Introduction de la campagne',
    loading: 'Démarrage du scénario…',
    kind: 'Campagne',
  },
  en: {
    title: 'Campaigns',
    hint: 'Choose a campaign.',
    empty: 'No compatible campaigns are installed.',
    menu: 'Game menu',
    close: 'Close',
    resources: 'Kingdom resources',
    intro: 'Campaign introduction',
    loading: 'Starting scenario…',
    kind: 'Campaign',
  },
}
const selected = (process.env.CASES || 'list,empty,interludes,amounts').split(
  ',',
)
const portraits = [
  { width: 320, height: 568 },
  { width: 360, height: 640 },
  { width: 390, height: 844 },
]
const landscapes = [
  { width: 568, height: 280 },
  { width: 716, height: 279 },
]
const cases = [
  ...screenCases,
  ...Object.values(supplementalScreenSuites).flat(),
]
const caseState = (screen: string): MatrixState =>
  stateFor(cases.find(([title]) => title === screen))
const overlaps = (first: HeaderBounds, second: HeaderBounds): boolean =>
  first.x < second.x + second.width - 0.1 &&
  second.x < first.x + first.width - 0.1 &&
  first.y < second.y + second.height - 0.1 &&
  second.y < first.y + first.height - 0.1

async function expectApart(parts: Locator[], place: string): Promise<void> {
  const boxes = []
  for (const part of parts) {
    await expect(part, place).toBeInViewport({ ratio: 1 })
    boxes.push(await part.boundingBox())
  }
  for (const [index, box] of boxes.entries())
    for (const other of boxes.slice(index + 1)) {
      if (box === null || other === null) {
        throw new Error('Missing header bounds')
      }
      expect(overlaps(box, other), `${place} ${index}`).toBe(false)
    }
}
async function expectStacked(
  upper: Locator,
  lower: Locator,
  place: string,
): Promise<void> {
  const [above, below] = [await upper.boundingBox(), await lower.boundingBox()]
  if (above === null || below === null) {
    throw new Error('Missing title or hint bounds')
  }
  expect(below.y, place).toBeGreaterThanOrEqual(above.y + above.height - 0.1)
}
const chrome = (page: Page, words: HeaderWords): [Locator, Locator] => [
  page.getByRole('button', { name: words.menu, exact: true }),
  page.getByRole('list', { name: words.resources }),
]
const campaignParts = (
  page: Page,
  words: HeaderWords,
): [Locator, Locator, Locator] => [
  page.getByRole('heading', { name: words.title, exact: true }),
  page.getByText(words.hint, { exact: true }),
  page.getByRole('button', { name: words.close, exact: true }),
]
const interludeParts = (
  page: Page,
  words: HeaderWords,
  screen: string,
): Locator[] => {
  if (words[screen] === undefined) {
    throw new Error('Missing interlude title')
  }
  return [
    page.getByText(words.kind, { exact: true }),
    page.getByRole('heading', { name: words[screen], level: 1, exact: true }),
  ]
}

async function expectWholeAmounts(
  page: Page,
  words: HeaderWords,
  place: string,
): Promise<void> {
  const items = page
    .getByRole('list', { name: words.resources })
    .getByRole('listitem')
  await expect(items, place).toHaveCount(8)
  for (const item of await items.all()) {
    const amount = item.getByText(/^9\D999(\D999)?$/)
    const [outer, inner] = [
      await item.boundingBox(),
      await amount.boundingBox(),
    ]
    if (inner === null || outer === null) {
      throw new Error('Missing resource bounds')
    }
    expect(inner.x + inner.width, place).toBeLessThanOrEqual(
      outer.x + outer.width + 0.5,
    )
  }
}

async function exerciseHeaders(
  browser: Browser,
  language: string,
  context: string,
): Promise<number> {
  const page = await browser.newPage({ hasTouch: true })
  await silenceTestAudio(page)
  const show = await openShell(page, cases, language)
  const words = wording[language]
  if (words === undefined) {
    throw new Error('Missing header language')
  }
  const openAt = async (
    screen: string,
    viewport: HeaderViewport,
  ): Promise<string> => {
    await page.setViewportSize(viewport)
    await show(caseState(screen))
    return `${context} ${screen} ${viewport.width}x${viewport.height}`
  }
  const steps: Record<string, () => Promise<void>> = {
    list: async (): Promise<void> => {
      for (const viewport of portraits) {
        const place = await openAt('campaigns', viewport)
        const [menu] = chrome(page, words)
        const [title, hint, close] = campaignParts(page, words)
        await expectApart([title, hint, close, menu], place)
        await expectStacked(title, hint, place)
      }
      for (const viewport of landscapes) {
        const place = await openAt('campaigns', viewport)
        const [title, hint, close] = campaignParts(page, words)
        const parts = [title, hint, close, ...chrome(page, words)]
        await expectApart(parts, place)
        await expectStacked(title, hint, place)
      }
    },
    empty: async (): Promise<void> => {
      for (const viewport of [...portraits, ...landscapes]) {
        const place = await openAt('campaign-empty', viewport)
        const message = page.getByText(words.empty, { exact: true })
        const parts = campaignParts(page, words)
        await expectApart([message, ...parts], place)
      }
    },
    interludes: async (): Promise<void> => {
      for (const viewport of landscapes)
        for (const screen of ['intro', 'loading']) {
          const place = await openAt(`campaign-setup-${screen}`, viewport)
          const parts = interludeParts(page, words, screen)
          await expectApart([...parts, ...chrome(page, words)], place)
        }
    },
    amounts: async (): Promise<void> => {
      for (const viewport of landscapes)
        await expectWholeAmounts(page, words, await openAt('setup', viewport))
    },
  }
  let failures = 0
  for (const name of selected)
    try {
      if (steps[name] === undefined) {
        throw new Error('Unknown header check')
      }
      await steps[name]()
      console.log(`PASS ${context}: ${name}`)
    } catch (error) {
      if (!(error instanceof Error)) {
        throw new Error('Header check failed')
      }
      failures++
      console.error(`FAIL ${context}: ${name}\n${error.message}`)
    }
  await page.close()
  return failures
}

let failed = 0
for (const [engineName, engine] of Object.entries({ chromium, webkit })) {
  const browser = await engine.launch({ headless: true })
  try {
    for (const language of ['fr', 'en'])
      failed += await exerciseHeaders(
        browser,
        language,
        `${engineName} ${language}`,
      )
  } finally {
    await browser.close()
  }
}
if (failed) throw new Error(`${failed} header checks failed`)
