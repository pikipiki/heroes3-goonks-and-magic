import assert from 'node:assert/strict'
import { townServiceScreenCases } from './town-service-screen-cases.mts'
import { assertScreenIdentity } from './screen-identity-cases.mts'
import { assertTavernScreen, tavernScreenCases } from './tavern-screen-cases.mts'
import { assertOnlineLobbyRemount, assertOnlineNotice, onlineNoticeScreenCases } from './online-notice-screen-cases.mts'
import { constructionScreenCases, showTownConstructionScreen } from './town-construction-screen-cases.mts'
import { assertCampaignClose, assertCampaignDialog, assertCampaignDialogReceipt, assertCampaignScreen, campaignDialogScreenCases, campaignScreenCases } from './campaign-screen-cases.mjs'
import {
  commanderLevelScreenCases,
  assertCommanderLevelScreen,
} from './commander-level-screen-cases.mts'
import {
  campaignMediaScreenCases,
  assertCampaignMediaScreen,
  routeCampaignMedia,
} from './campaign-media-screen-cases.mjs'
import {
  troopManagementScreenCases,
  assertTroopManagementScreen,
} from './troop-management-screen-cases.mts'
import {
  hostedFlowScreenCases,
  assertHostedFlowScreen,
  installHostedFlowFixture,
} from './hosted-flow-screen-cases.mjs'
import {
  hostedAlertsScreenCases,
  assertHostedAlertsScreen,
  hostedDeleteScreenCases,
  assertHostedDeleteScreen,
} from './hosted-saved-screen-cases.mjs'
import {
  troopEquipmentScreenCases,
  assertTroopEquipmentScreen,
} from './troop-equipment-screen-cases.mts'
import {
  battleInspectionScreenCases,
  assertBattleInspectionScreen,
} from './battle-inspection-screen-cases.mts'
import {
  battleCameraScreenCases,
  assertBattleCameraScreen,
} from './battle-camera-screen-cases.mjs'
import {
  henchmanScreenCases,
  assertHenchmanScreen,
} from './henchman-screen-cases.mts'
import {
  adventureLoadingScreenCases,
  assertAdventureLoadingScreen,
} from './adventure-loading-screen-cases.mts'
import {
  menuLaunchScreenCases,
  assertMenuLaunchScreen,
} from './menu-launch-screen-cases.mts'
import {
  heroExchangeSplitScreenCases,
  assertHeroExchangeSplitScreen,
} from './hero-exchange-split-screen-cases.mts'
import {
  onlineLoginScreenCases,
  assertOnlineLoginScreen,
} from './online-login-screen-cases.mts'
import { marketScreenCases, assertMarketScreen } from './market-screen-cases.mts'
import {
  mageGuildScreenCases,
  assertMageGuildScreen,
} from './mage-guild-screen-cases.mts'
import {
  assertProgressionReceipt, assertProgressionScreen, progressionScreenCases,
} from './progression-screen-cases.mts'
import {
  mithrilPriceScreenCases,
  assertMithrilPriceScreen,
} from './mithril-price-screen-cases.mjs'
import {
  assertSpellbookStateScreen,
  spellbookStateScreenCases,
} from './spellbook-state-screen-cases.mts'
import {
  battleResultScreenCases,
  assertBattleResultScreen,
} from './battle-result-screen-cases.mts'

export const supplementalScreenSuites = {
  construction: constructionScreenCases,
  tavern: tavernScreenCases,
  market: marketScreenCases,
  'mage-guild': mageGuildScreenCases,
  progression: progressionScreenCases,
  'mithril-prices': mithrilPriceScreenCases,
  'spellbook-states': spellbookStateScreenCases,
  campaigns: campaignScreenCases,
  'campaign-dialogs': campaignDialogScreenCases,
  'commander-level': commanderLevelScreenCases,
  'campaign-media': campaignMediaScreenCases,
  'troop-management': troopManagementScreenCases,
  'hosted-flow': hostedFlowScreenCases,
  'hosted-alerts': hostedAlertsScreenCases,
  'hosted-delete': hostedDeleteScreenCases,
  'troop-equipment': troopEquipmentScreenCases,
  'battle-inspection': battleInspectionScreenCases,
  'battle-camera': battleCameraScreenCases,
  'battle-results': battleResultScreenCases,
  henchman: henchmanScreenCases,
  'adventure-loading': adventureLoadingScreenCases,
  'menu-launch': menuLaunchScreenCases,
  'hero-exchange-split': heroExchangeSplitScreenCases,
  'online-login': onlineLoginScreenCases,
  'online-notices': onlineNoticeScreenCases,
}

const supplementalAssertions = new Map([
  ['hall-locked', assertHallAvailability],
  ['hall-adibou-sold-out', assertHallAvailability],
  ...onlineNoticeScreenCases.map(([screen]) => [screen, assertOnlineNotice]),
  ...tavernScreenCases.map(([screen]) => [screen, assertTavernScreen]),
  ...marketScreenCases.map(([screen]) => [screen, assertMarketScreen]),
  ...mageGuildScreenCases.map(([screen]) => [screen, assertMageGuildScreen]),
  ...progressionScreenCases.map(([screen]) => [screen, assertProgressionScreen]),
  ...mithrilPriceScreenCases.map(([screen]) => [screen, assertMithrilPriceScreen]),
  ...spellbookStateScreenCases.map(([screen]) => [screen, assertSpellbookStateScreen]),
  ...constructionScreenCases.map(([screen]) => [screen, showTownConstructionScreen]),
  ...campaignScreenCases.map(([screen]) => [screen, assertCampaignScreen]),
  ...campaignDialogScreenCases.map(([screen]) => [screen, assertCampaignDialog]),
  ...commanderLevelScreenCases.map(([screen]) => [screen, assertCommanderLevelScreen]),
  ...campaignMediaScreenCases.map(([screen]) => [screen, assertCampaignMediaScreen]),
  ...troopManagementScreenCases.map(([screen]) => [screen, assertTroopManagementScreen]),
  ...hostedFlowScreenCases.map(([screen]) => [screen, assertHostedFlowScreen]),
  ...hostedAlertsScreenCases.map(([screen]) => [screen, assertHostedAlertsScreen]),
  ...hostedDeleteScreenCases.map(([screen]) => [screen, assertHostedDeleteScreen]),
  ...troopEquipmentScreenCases.map(([screen]) => [screen, assertTroopEquipmentScreen]),
  ...battleInspectionScreenCases.map(([screen]) => [screen, assertBattleInspectionScreen]),
  ...battleCameraScreenCases.map(([screen]) => [screen, assertBattleCameraScreen]),
  ...battleResultScreenCases.map(([screen]) => [screen, assertBattleResultScreen]),
  ...henchmanScreenCases.map(([screen]) => [screen, assertHenchmanScreen]),
  ...adventureLoadingScreenCases.map(([screen]) => [
    screen,
    assertAdventureLoadingScreen,
  ]),
  ...menuLaunchScreenCases.map(([screen]) => [screen, assertMenuLaunchScreen]),
  ...heroExchangeSplitScreenCases.map(([screen]) => [
    screen,
    assertHeroExchangeSplitScreen,
  ]),
  ...onlineLoginScreenCases.map(([screen]) => [screen, assertOnlineLoginScreen]),
])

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
  await assertScreenIdentity(page, entry[0], language)
  if (entry[0] === 'hero-backpack') await assertBackpackLabels(page)
  if (entry[0] === 'campaign-setup-scenario') await assertCampaignClose(page)
  if (entry[0].startsWith('campaign-dialog-')) await assertCampaignDialogReceipt(page, entry[0], stateFor(entry))
  if (entry[0] === 'online-create') await assertOnlineLobbyRemount(page, stateFor(entry))
  if (entry[0] === 'progression-family') await assertProgressionReceipt(page, stateFor(entry))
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
import { base } from './matrix-models.mts'
import { adventureCases } from './matrix-adventure.mts'
import { heroesCases } from './matrix-heroes.mts'
import { commandsCases } from './matrix-commands.mts'

export const screenCases = [
  ...adventureCases,
  ...heroesCases,
  ...commandsCases,
  ...townServiceScreenCases,
]
export const stateFor=entry=>({...base,...entry[1]});

export function matrixCasesFor(format, selection) {
  const requested = selection?.split(',')
  const cases = format === 'desktop'
    ? [['hosted-home', { mode: 'menu', day: 0 }, '#game-menu-toggle']]
    : requested
      ? [...screenCases, ...Object.values(supplementalScreenSuites).flat()]
      : screenCases
  return selection ? cases.filter(([screen]) => requested.includes(screen)) : cases
}
