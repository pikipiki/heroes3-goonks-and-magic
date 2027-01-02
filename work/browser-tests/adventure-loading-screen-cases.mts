import assert from 'node:assert/strict'

import type { ScreenDefinition } from './material-screen-cases.types.mts'
import type { ConfiguredPage } from './remaining-g2-actions.types.mts'

const loading = { mode: 'dialog', sessionState: 5 }

export const adventureLoadingScreenCases = [
  ['adventure-loading-engine', loading],
  ['adventure-loading-first-window', loading],
] satisfies ScreenDefinition[]

async function waitForLoadingPhase(
  page: ConfiguredPage,
  sessionState: number,
): Promise<void> {
  await page.waitForFunction(
    (expected) => window.goonkMobileState?.sessionState === expected,
    sessionState,
  )
  const resources = page.locator('#mobile-app .mobile-resources')
  await resources.evaluate(async (container) => {
    await Promise.all(
      Array.from(container.querySelectorAll('img'), (image) => image.decode()),
    )
    await document.fonts.ready
    const top = container.closest<HTMLElement>('.mobile-top')
    if (top === null) {
      throw new Error('Missing mobile header')
    }
    delete top.dataset.matrixPosition
    delete top.dataset.matrixStableFrames
  })
  await page.waitForFunction(
    () => {
      const top = document.querySelector<HTMLElement>(
        '#mobile-app > .mobile-top',
      )
      const status = document.querySelector('.mobile-loading-status')
      if (!top || !status) return false
      const boxes = [
        top.getBoundingClientRect(),
        status.getBoundingClientRect(),
      ]
      const position = boxes
        .flatMap((box) => [box.x, box.y, box.width, box.height])
        .join(',')
      const stableFrames =
        position === top.dataset.matrixPosition
          ? Number(top.dataset.matrixStableFrames) + 1
          : 0
      top.dataset.matrixPosition = position
      top.dataset.matrixStableFrames = String(stableFrames)
      return stableFrames >= 6
    },
    undefined,
    { timeout: 5000 },
  )
}

export async function assertAdventureLoadingScreen(
  page: ConfiguredPage,
  screen: string,
  language: string,
): Promise<void> {
  const root = page.locator('#mobile-app')
  const status = root.locator('.mobile-loading-status')
  await status.waitFor()
  await waitForLoadingPhase(page, loading.sessionState)
  if (screen === 'adventure-loading-first-window') {
    await page.evaluate(() => {
      window.dispatchEvent(
        new CustomEvent('goonk-state', {
          detail: { ...window.goonkMobileState, sessionState: 6 },
        }),
      )
    })
    await waitForLoadingPhase(page, 6)
  }
  assert.equal(await root.getAttribute('data-ui-loading'), 'true')
  const name =
    language === 'fr' ? 'Chargement de l’aventure…' : 'Loading adventure…'
  assert.equal(await status.getByRole('progressbar', { name }).count(), 1)
  for (const selector of ['.mobile-nav', '.scene-hint', '.scene-tools']) {
    assert(await root.locator(selector).isHidden(), selector)
  }
  const box = await status.boundingBox()
  assert(box && box.y >= 0 && box.y + box.height <= page.viewportSize().height)
}
