import assert from 'node:assert/strict'

const loading = { mode: 'dialog', sessionState: 5 }

export const adventureLoadingScreenCases = [
  ['adventure-loading-engine', loading],
  ['adventure-loading-first-window', loading],
]

async function waitForLoadingPhase(page, sessionState) {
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
    const top = container.closest('.mobile-top')
    delete top.dataset.matrixPosition
    delete top.dataset.matrixStableFrames
  })
  await page.waitForFunction(
    () => {
      const top = document.querySelector('#mobile-app > .mobile-top')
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

export async function assertAdventureLoadingScreen(page, screen, language) {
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
