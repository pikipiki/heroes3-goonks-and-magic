import assert from 'node:assert/strict'
import { townServiceScreenCases } from './town-service-screen-cases.mts'
import { assertScreenIdentity } from './screen-identity-cases.mts'
import { assertOnlineLobbyRemount } from './online-notice-screen-cases.mts'
import { assertCampaignClose, assertCampaignDialogReceipt } from './campaign-screen-cases.mjs'
import { routeCampaignMedia } from './campaign-media-screen-cases.mjs'
import { hostedFlowScreenCases, installHostedFlowFixture } from './hosted-flow-screen-cases.mjs'
import { hostedAlertsScreenCases, hostedDeleteScreenCases } from './hosted-saved-screen-cases.mjs'
import { assertProgressionReceipt } from './progression-screen-cases.mts'
import { supplementalChecks, supplementalScreenSuites } from './matrix-suites.mts'

export { supplementalScreenSuites }

const supplementalAssertions = supplementalChecks(assertHallAvailability)

export function isSupplementalScreen(screen) {
  return supplementalAssertions.has(screen)
}

export async function assertSupplementalScreen(page, screen, language) {
  await supplementalAssertions.get(screen)?.(page, screen, language)
}

async function assertBackpackLabels(page) {
  const labels = page.locator('.hero-artifact-slot > strong:visible')
  assert.equal(await labels.count(), 3)
  const fits = await labels.evaluateAll((nodes) =>
    nodes.every((node) => {
      const card = node.parentElement.getBoundingClientRect()
      const text = document.createRange()
      text.selectNodeContents(node)
      return [...text.getClientRects()].every(
        (line) => line.left >= card.left - 1 && line.right <= card.right + 1 && line.bottom <= card.bottom + 1,
      )
    }),
  )
  assert(fits, 'Full artefact names fit inside their backpack cards')
}

export async function assertScreenReceipt(page, entry, language) {
  const { requireDialog } = await import('./matrix-dialogs.mts')
  await assertScreenIdentity(page, entry[0], language)
  if (entry[0] === 'hero-backpack') await assertBackpackLabels(page)
  if (entry[0] === 'campaign-setup-scenario') await assertCampaignClose(page)
  if (entry[0].startsWith('campaign-dialog-')) await assertCampaignDialogReceipt(page, entry[0], requireDialog(stateFor(entry), 'campaign'))
  if (entry[0] === 'online-create') await assertOnlineLobbyRemount(page, stateFor(entry))
  if (entry[0] === 'progression-family') await assertProgressionReceipt(page, requireDialog(stateFor(entry), 'progression'))
}

async function assertHallAvailability(page, screen, language) {
  const hall = page.locator('.hall-layout')
  const purchase = hall.locator('[data-hall-buy]')
  const help = hall.getByRole('button', { name: /^(How to unlock|Comment débloquer)/u })
  const locked = screen === 'hall-locked'
  const primary = locked ? help : purchase
  const unavailable = locked ? purchase : help
  const french = language === 'fr'
  await primary.waitFor({ state: 'visible' })
  assert.equal(await primary.isEnabled(), locked)
  assert.match(await primary.textContent(), locked
    ? (french ? /Comment débloquer/u : /How to unlock/u)
    : (french ? /Stock épuisé/u : /Sold out/u))
  assert.equal(await unavailable.isVisible(), false)
  if (process.env.UI_MATRIX_CAPTURE_SOURCE !== 'reference') assert.equal(await unavailable.count(), 0)
  if (!locked) assert.equal(await hall.locator('.hall-form canvas').count(), 2)
}

export async function routeSupplementalScreenAssets(page, cases) {
  if (cases.some(([screen]) => screen.startsWith('campaign-media-'))) {
    await routeCampaignMedia(page)
  }
  const hostedScreens = new Set(
    [...hostedFlowScreenCases, ...hostedAlertsScreenCases, ...hostedDeleteScreenCases].map(([screen]) => screen),
  )
  if (cases.some(([screen]) => hostedScreens.has(screen))) {
    const canCreate = cases.some(([screen]) => !screen.startsWith('hosted-recovery-'))
    await installHostedFlowFixture(page, canCreate)
  }
}

export const matrixViewports = {
  phone: [
    { width: 320, height: 568 },
    { width: 360, height: 640 },
    { width: 430, height: 932 },
    { width: 568, height: 280 },
    { width: 716, height: 279 },
    { width: 844, height: 390 },
  ],
  tablet: [
    { width: 820, height: 1180 },
    { width: 1180, height: 820 },
  ],
  desktop: [
    { width: 1024, height: 768 },
    { width: 1366, height: 768 },
  ],
}

// Public model shapes, no saves and no native engine mutations.
import { selectMatrixCases, stateFor } from './matrix-selection.mts'
import { adventureCases } from './matrix-adventure.mts'
import { heroesCases } from './matrix-heroes.mts'
import { commandsCases } from './matrix-commands.mts'

export const screenCases = [
  ...adventureCases,
  ...heroesCases,
  ...commandsCases,
  ...townServiceScreenCases,
]
export { stateFor }

export function matrixCasesFor(format, selection) {
  return selectMatrixCases(screenCases, supplementalScreenSuites, format, selection)
}
