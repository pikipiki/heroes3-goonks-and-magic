import {
  chromium,
  expect,
  webkit,
} from '../../tests/quality/node_modules/playwright/test.mjs'
import { stateFor, screenCases } from './material-screen-cases.mjs'
import { openShell, readEntries } from './shell-fixture.mjs'
import { silenceTestAudio } from './silent-audio.mts'

import type { Browser, Page } from 'playwright'
import type { MatrixCase } from './material-screen-cases.mjs'
import type { FocusEntry } from './shell-fixture.mjs'
import type {
  ShellParts,
  ShellState,
  ShellViewport,
} from './shell-accessibility-e2e.types.mts'

const everyPart = ['menu', 'resources', 'calendar', 'navigation', 'scene']
const kingdom = ['menu', 'resources', 'calendar']
const screens: Record<string, Record<string, string[]>> = {
  home: { portrait: ['menu'], landscape: ['menu'] },
  setup: { portrait: ['menu'], landscape: ['menu'] },
  load: { portrait: ['menu'], landscape: ['menu'] },
  campaigns: { portrait: ['menu'], landscape: ['menu'] },
  town: { portrait: everyPart, landscape: everyPart },
  market: { portrait: kingdom, landscape: ['menu', 'resources'] },
  'online-create': { portrait: ['menu'], landscape: ['menu'] },
  'online-match': { portrait: ['menu'], landscape: ['menu'] },
  campaign: { portrait: ['menu'], landscape: ['menu'] },
  'hero-army': { portrait: kingdom, landscape: ['menu'] },
  'spellbook-adventure': { portrait: kingdom, landscape: ['menu'] },
  'mage-guild': { portrait: ['menu', 'calendar'], landscape: ['menu'] },
  tavern: { portrait: kingdom, landscape: ['menu'] },
  exchange: { portrait: [], landscape: ['menu', 'resources'] },
  message: { portrait: [], landscape: [] },
  connecting: { portrait: [], landscape: [] },
  recruit: {
    portrait: [...kingdom, 'navigation'],
    landscape: ['menu', 'navigation'],
  },
  battle: {
    portrait: ['menu', 'navigation', 'scene'],
    landscape: ['menu', 'navigation', 'scene'],
  },
}
const outsideKingdom = new Set([
  'home',
  'setup',
  'load',
  'campaigns',
  'online-create',
  'online-match',
  'campaign',
  'connecting',
])
const withoutControls: Record<string, string> = {
  connecting: 'Ouverture des options de partie',
}
const modalScreens = new Set([
  'market',
  'hero-army',
  'spellbook-adventure',
  'mage-guild',
  'tavern',
  'exchange',
  'message',
])

function screenState(name: string): ShellState {
  const entry: MatrixCase = screenCases.find(([title]) => title === name) ?? [
    name,
    { mode: name },
  ]
  const state = stateFor(entry)
  if (outsideKingdom.has(name))
    return { ...state, resources: undefined, day: undefined }
  return state
}

function partsOf(page: Page): ShellParts {
  const navigation = page.getByRole('navigation', { name: 'Actions du jeu' })
  return {
    menu: page.getByRole('button', { name: 'Menu du jeu', exact: true }),
    resources: page.getByRole('list', { name: 'Ressources du royaume' }),
    calendar: page.getByRole('button', {
      name: /^(?:.+\. )?Jour \d|^\dJ \dS/u,
    }),
    navigation: navigation.getByRole('button').first(),
    scene: page
      .getByRole('main')
      .getByLabel(
        /^(?:Scène de jeu tactile$|Créature active|Champ de bataille)/u,
      ),
  }
}

async function expectParts(
  parts: ShellParts,
  present: string[],
  context: string,
): Promise<void> {
  for (const [name, part] of Object.entries(parts)) {
    const message = `${context}: ${name}`
    if (present.includes(name)) {
      await expect(part, message).toBeVisible()
      await expect(part, message).toHaveCount(1)
    } else await expect(part, message).toBeHidden()
  }
}

async function readTabOrder(
  page: Page,
  engineName: string,
  context: string,
): Promise<FocusEntry[]> {
  const key =
    engineName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab'
  const trail = page.getByLabel('Focus trail', { exact: true })
  for (let press = 0; press < 40; press += 1) {
    await page.keyboard.press(key)
    await expect(
      trail,
      `${context}: focus never rests under another screen`,
    ).not.toContainText(/measuring|covered/u)
  }
  return readEntries(page, 'Focus trail')
}

async function expectReachableFocus(
  page: Page,
  engineName: string,
  name: string,
  present: string[],
  context: string,
): Promise<void> {
  const trail = await readTabOrder(page, engineName, context)
  if (Object.hasOwn(withoutControls, name)) {
    if (withoutControls[name] === undefined) {
      throw new Error('Missing screen heading')
    }
    const heading = page.getByRole('heading', { name: withoutControls[name] })
    await expect(heading, context).toBeVisible()
    await expect(page.getByRole('button'), context).toHaveCount(0)
    expect(trail, context).toEqual([])
    return
  }
  const regions = new Set(trail.map(({ region }) => region))
  expect(regions, `${context}: the keyboard reaches a control`).toContain(
    present.includes('navigation') ? 'navigation' : 'screen',
  )
  if (!present.includes('navigation'))
    expect(regions, context).not.toContain('navigation')
  if (modalScreens.has(name)) {
    expect(regions, context).not.toContain('top bar')
    expect(regions, context).not.toContain('calendar')
  }
}

async function exerciseShell(
  browser: Browser,
  engineName: string,
  orientation: string,
  viewport: ShellViewport,
): Promise<void> {
  const page = await browser.newPage({ viewport, hasTouch: true })
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await silenceTestAudio(page)
  const parts = partsOf(page)
  const show = await openShell(page, screenCases)
  await show(screenState('map'))
  await expectParts(parts, everyPart, `${orientation} map`)
  for (const [name, expected] of Object.entries(screens)) {
    const context = `${engineName} ${orientation} ${name}`
    const present = expected[orientation]
    if (present === undefined) {
      throw new Error('Missing shell orientation')
    }
    await show(screenState(name))
    await expectParts(parts, present, context)
    await expectReachableFocus(page, engineName, name, present, context)
    await show(screenState('map'))
    await expectParts(parts, everyPart, `${context}, back to the map`)
  }
  await page.getByRole('button', { name: 'Fin tour', exact: true }).tap()
  const sent = page.getByLabel('Sent commands', { exact: true })
  await expect(sent, 'one listener after every screen').toHaveText(
    '[[3,0,0,0,0,0]]',
  )
  expect(errors).toEqual([])
  await page.close()
}

for (const [engineName, engine] of Object.entries({ chromium, webkit })) {
  const browser = await engine.launch({ headless: true })
  try {
    for (const [orientation, viewport] of Object.entries({
      portrait: { width: 390, height: 844 },
      landscape: { width: 844, height: 390 },
    })) {
      await exerciseShell(browser, engineName, orientation, viewport)
      console.log(
        `PASS ${engineName} ${orientation}: ${Object.keys(screens).length} screens, shell exceptions hidden, unreachable and restored`,
      )
    }
  } finally {
    await browser.close()
  }
}
