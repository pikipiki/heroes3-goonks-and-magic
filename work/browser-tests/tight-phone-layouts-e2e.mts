import { required } from '../../src/browser/required-value.mts'
import {
  chromium,
  expect,
  webkit,
} from '../../tests/quality/node_modules/playwright/test.mjs'
import { screenCases, stateFor } from './material-screen-cases.mjs'
import { openShell } from './shell-fixture.mts'
import { silenceTestAudio } from './silent-audio.mts'

import type { Page, Locator } from 'playwright'
import type { MatrixState } from './material-screen-cases.mjs'

type Bounds = NonNullable<Awaited<ReturnType<Locator['boundingBox']>>>
type ShowScreen = Awaited<ReturnType<typeof openShell>>
type PhoneState = MatrixState & {
  readonly creatureUpgrades?: readonly { readonly id: number }[]
}

const wording: Record<
  string,
  {
    resources: string
    actions: string[]
    menu: string
    settings: string
    choices: string[]
  }
> = {
  fr: {
    resources: 'Ressources du royaume',
    actions: ['Marcher', 'Fin tour', 'Villes', 'Troupes'],
    menu: 'Menu du jeu',
    settings: 'Réglages',
    choices: [
      'Déplacement en un clic',
      'Masquer les déplacements ennemis',
      'Déplacement des troupes en un clic',
      'Sélection des sorts en un clic',
      'Estimation des pertes et des soins',
    ],
  },
  en: {
    resources: 'Kingdom resources',
    actions: ['Move', 'End turn', 'Towns', 'Troops'],
    menu: 'Game menu',
    settings: 'Settings',
    choices: [
      'One-click movement',
      'Hide enemy movement',
      'One-click troop movement',
      'One-click spell selection',
      'Casualty and healing estimates',
    ],
  },
}
type PhoneWords = (typeof wording)[keyof typeof wording]

const caseState = (screen: string): PhoneState =>
  stateFor(screenCases.find(([title]) => title === screen))

const overlaps = (first: Bounds, second: Bounds | null): boolean => {
  if (second === null) {
    throw new Error('Missing comparison bounds')
  }

  return (
    first.x < second.x + second.width - 0.1 &&
    second.x < first.x + first.width - 0.1 &&
    first.y < second.y + second.height - 0.1 &&
    second.y < first.y + first.height - 0.1
  )
}

async function expectResources(
  page: Page,
  show: ShowScreen,
  words: PhoneWords,
  context: string,
): Promise<void> {
  const topBar = { width: 320, height: 56 }
  for (const viewport of [
    { width: 320, height: 568 },
    { width: 320, height: 844 },
    { width: 360, height: 640 },
  ]) {
    await page.setViewportSize(viewport)
    await show(caseState('map'))
    const place = `${context} resources ${viewport.width}x${viewport.height}`
    const amounts = page
      .getByRole('list', { name: words.resources })
      .getByText(/^9\D999(\D999)?$/)
    await expect(amounts, place).toHaveCount(8)
    await expect(async () => {
      const boxes = []
      for (const amount of await amounts.all())
        boxes.push(await amount.boundingBox())

      for (const [index, box] of boxes.entries()) {
        if (box === null) {
          throw new Error('Missing resource bounds')
        }

        expect(box.y + box.height, place).toBeLessThanOrEqual(topBar.height)
        for (const other of boxes.slice(index + 1))
          expect(overlaps(box, other), place).toBe(false)
      }
    }).toPass({ timeout: 5000 })
  }
}

async function expectActionBar(
  page: Page,
  show: ShowScreen,
  words: PhoneWords,
  context: string,
): Promise<void> {
  for (const viewport of [
    { width: 320, height: 568 },
    { width: 320, height: 640 },
    { width: 360, height: 640 },
    { width: 390, height: 844 },
    { width: 716, height: 320 },
  ]) {
    await page.setViewportSize(viewport)
    await show({ ...caseState('map'), heroes: [], heroId: null, heroName: '' })
    const shown = viewport.width > viewport.height ? 2 : words.actions.length
    for (const name of words.actions.slice(0, shown)) {
      const place = `${context} ${name} ${viewport.width}x${viewport.height}`
      const action = page.getByRole('button', { name })
      await expect(action, place).toBeInViewport({ ratio: 1 })
      await expect(async () => {
        const box = await action.boundingBox()
        if (box === null) {
          throw new Error('Missing action bounds')
        }

        expect(Math.min(box.width, box.height), place).toBeGreaterThanOrEqual(
          48,
        )
      }).toPass({ timeout: 5000 })
    }
  }
}

async function expectUpgradePrice(
  page: Page,
  show: ShowScreen,
  words: PhoneWords,
  context: string,
): Promise<void> {
  const state = caseState('creature-upgrades')
  if (state.creatureUpgrades === undefined) {
    throw new Error('Missing creature upgrades')
  }

  const [upgrade] = state.creatureUpgrades
  const cost = [0, 0, 0, 0, 0, 0, 3000, 0]
  for (const viewport of [
    { width: 568, height: 280 },
    { width: 716, height: 279 },
    { width: 844, height: 390 },
    { width: 320, height: 568 },
  ]) {
    await page.setViewportSize(viewport)
    await show({ ...state, creatureUpgrades: [{ ...upgrade, cost }] })
    const place = `${context} price ${viewport.width}x${viewport.height}`
    const price = page.getByText(/^3\s000$/)
    await expect(price, place).toBeVisible()
    await expect
      .poll(
        async () => required(await price.boundingBox(), 'price bounds').height,
        { message: place },
      )
      .toBeLessThanOrEqual(24)
  }
}

async function expectSettings(
  page: Page,
  show: ShowScreen,
  words: PhoneWords,
  context: string,
): Promise<void> {
  await page.setViewportSize({ width: 320, height: 844 })
  await show(caseState('settings'))
  await page.getByRole('button', { name: words.menu, exact: true }).tap()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name: words.settings, exact: true }).tap()
  for (const [width, tallest] of [
    [320, 48],
    [390, 24],
  ]) {
    if (width === undefined || tallest === undefined) {
      throw new Error('Missing settings dimensions')
    }

    await page.setViewportSize({ width, height: 844 })
    for (const name of words.choices) {
      const place = `${context} ${name} ${width}`
      const choice = dialog.getByRole('checkbox', { name, exact: true })
      await expect(choice, place).toBeEnabled()
      await expect(async () => {
        const text = dialog.getByText(name, { exact: true })
        const label = await text.boundingBox()
        if (label === null) {
          throw new Error('Missing setting bounds')
        }

        expect(label.height, place).toBeLessThanOrEqual(tallest)
        expect(label.x + label.width, place).toBeLessThanOrEqual(width)
      }).toPass({ timeout: 5000 })
    }
  }
}

const checks: Record<string, typeof expectResources> = {
  resources: expectResources,
  actions: expectActionBar,
  price: expectUpgradePrice,
  settings: expectSettings,
}
const selected = process.env.CASES?.split(',') ?? Object.keys(checks)

for (const [engineName, engine] of Object.entries({ chromium, webkit })) {
  const browser = await engine.launch({ headless: true })
  try {
    for (const language of ['fr', 'en'])
      for (const check of selected) {
        const page = await browser.newPage({ hasTouch: true })
        await silenceTestAudio(page)
        const show = await openShell(page, screenCases, language)
        const context = `${engineName} ${language}`
        if (checks[check] === undefined) {
          throw new Error('Unknown phone check')
        }

        if (wording[language] === undefined) {
          throw new Error('Unknown language')
        }

        await checks[check](page, show, wording[language], context)
        await page.close()
        console.log(`PASS ${context}: ${check}`)
      }
  } finally {
    await browser.close()
  }
}
