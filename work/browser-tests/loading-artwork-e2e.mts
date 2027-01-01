import { required } from '../../src/browser/required-value.mts'
import {
  chromium,
  expect,
  webkit,
} from '../../tests/quality/node_modules/playwright/test.mjs'
import { PNG } from '../../tests/quality/node_modules/pngjs/lib/png.js'
import { screenCases } from './material-screen-cases.mjs'
import { openShell } from './shell-fixture.mts'
import { silenceTestAudio } from './silent-audio.mts'

import type { Browser, Page } from 'playwright'

const engineScreens = ['menu', 'lobby', 'load', 'campaign', 'dialog']
const [, readyLobby] = required(
  screenCases.find(([name]) => name === 'setup'),
  'setup screen',
)
const viewports = {
  portrait: { size: { width: 390, height: 844 }, share: 0.3 },
  landscape: { size: { width: 844, height: 390 }, share: 0.5 },
}

async function artworkShare(page: Page): Promise<number> {
  const { data } = PNG.sync.read(await page.screenshot())
  let visible = 0
  for (let index = 0; index < data.length; index += 4)
    if (
      required(data[index], 'red') > 240 &&
      required(data[index + 1], 'green') < 15 &&
      required(data[index + 2], 'blue') > 240
    )
      visible += 1

  return visible / (data.length / 4)
}

async function followLaunch(
  page: Page,
  show: Awaited<ReturnType<typeof openShell>>,
  context: string,
  share: number,
): Promise<void> {
  await show({ mode: 'menu', sessionState: 0, windowToken: 1 })
  await show({ ...readyLobby, sessionState: 3, windowToken: 2 })
  await page
    .getByRole('button', { name: 'Commencer l’aventure', exact: true })
    .tap()
  await show({ mode: 'menu', sessionState: 5, windowToken: 3 })
  await expect
    .poll(() => artworkShare(page), {
      message: `${context}: artwork after the launch button`,
    })
    .toBeGreaterThan(share)
}

async function followLoading(
  page: Page,
  context: string,
  share: number,
): Promise<void> {
  const show = await openShell(page, screenCases)
  const scene = page.getByLabel('Scène de jeu tactile', { exact: true })
  const progress = page.getByRole('progressbar', {
    name: 'Chargement de l’aventure…',
  })
  for (const mode of engineScreens) {
    const message = `${context} ${mode}`
    await show({ mode: 'menu', sessionState: 0 })
    await expect(scene, message).toHaveCount(0)
    expect(await artworkShare(page), `${message}: covered menu`).toBe(0)

    await show({ mode, sessionState: 5 })
    await expect(progress, message).toBeVisible()
    await expect(scene, message).toBeVisible()
    await expect
      .poll(() => artworkShare(page), {
        message: `${message}: loading artwork`,
      })
      .toBeGreaterThan(share)

    await show({ mode: 'map', sessionState: 6, turn: true })
    await expect(progress, message).toHaveCount(0)
    await expect(scene, message).toBeVisible()
    await show({ mode: 'lobby', sessionState: 0 })
  }

  await followLaunch(page, show, context, share)
}

async function followFailedLaunch(page: Page, context: string): Promise<void> {
  const show = await openShell(page, screenCases)
  const menu = { mode: 'menu', windowToken: 1 }
  for (const failure of [
    { sessionState: 7 },
    { sessionState: 0 },
    { sessionState: 3 },
  ]) {
    const message = `${context} ${JSON.stringify(failure)}`
    await show({ ...menu, sessionState: 0 })
    await show({ ...readyLobby, sessionState: 3, windowToken: 2 })
    await page
      .getByRole('button', { name: 'Commencer l’aventure', exact: true })
      .tap()
    await show({ ...menu, sessionState: 3, windowToken: 3 })
    await expect(page.getByRole('progressbar'), message).toBeVisible()

    await show({ ...menu, ...failure })
    await expect(page.getByRole('progressbar'), message).toHaveCount(0)
    await expect(
      page.getByText(/La partie n’a pas pu démarrer/),
      message,
    ).toBeInViewport({ ratio: 1 })
    await page
      .getByRole('button', { name: 'Nouvelle aventure', exact: true })
      .click({ trial: true })
    if (process.env.UI_CAPTURE_DIR)
      await page.screenshot({
        path: `${process.env.UI_CAPTURE_DIR}/failed-${context.replace(' ', '-')}.png`,
      })
  }
}

async function verifyOrientation(
  browser: Browser,
  context: string,
  { size, share }: typeof viewports.portrait,
): Promise<void> {
  const page = await browser.newPage({ viewport: size, hasTouch: true })
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await silenceTestAudio(page)
  await followLoading(page, context, share)
  await followFailedLaunch(page, context)
  expect(errors).toEqual([])
  await page.close()
}

for (const [engineName, engine] of Object.entries({ chromium, webkit })) {
  const browser = await engine.launch({ headless: true })
  try {
    for (const [orientation, viewport] of Object.entries(viewports))
      await verifyOrientation(browser, `${engineName} ${orientation}`, viewport)

    console.log(
      `PASS ${engineName}: the loading artwork stays visible from ${engineScreens.length} engine screens`,
    )
  } finally {
    await browser.close()
  }
}
