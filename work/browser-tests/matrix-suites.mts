import {
  assertTavernScreen,
  tavernScreenCases,
} from './tavern-screen-cases.mts'
import {
  assertOnlineNotice,
  onlineNoticeScreenCases,
} from './online-notice-screen-cases.mts'
import {
  constructionScreenCases,
  showTownConstructionScreen,
} from './town-construction-screen-cases.mts'
import {
  assertCampaignDialog,
  assertCampaignScreen,
  campaignDialogScreenCases,
  campaignScreenCases,
} from './campaign-screen-cases.mjs'
import {
  commanderLevelScreenCases,
  assertCommanderLevelScreen,
} from './commander-level-screen-cases.mts'
import {
  campaignMediaScreenCases,
  assertCampaignMediaScreen,
} from './campaign-media-screen-cases.mjs'
import {
  troopManagementScreenCases,
  assertTroopManagementScreen,
} from './troop-management-screen-cases.mts'
import {
  hostedFlowScreenCases,
  assertHostedFlowScreen,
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
import {
  marketScreenCases,
  assertMarketScreen,
} from './market-screen-cases.mts'
import {
  mageGuildScreenCases,
  assertMageGuildScreen,
} from './mage-guild-screen-cases.mts'
import {
  assertProgressionScreen,
  progressionScreenCases,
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
import type { MatrixCase } from './material-screen-cases.types.mts'
import type { ScreenCheck } from './matrix-suites.types.mts'

export const supplementalScreenSuites: Readonly<
  Record<string, readonly MatrixCase[]>
> = {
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

export function supplementalChecks(
  hallCheck: ScreenCheck,
): Map<string, ScreenCheck> {
  const checks = new Map<string, ScreenCheck>([
    ['hall-locked', hallCheck],
    ['hall-adibou-sold-out', hallCheck],
  ])
  const suites: [readonly MatrixCase[], ScreenCheck][] = [
    [onlineNoticeScreenCases, assertOnlineNotice],
    [tavernScreenCases, assertTavernScreen],
    [marketScreenCases, assertMarketScreen],
    [mageGuildScreenCases, assertMageGuildScreen],
    [progressionScreenCases, assertProgressionScreen],
    [mithrilPriceScreenCases, assertMithrilPriceScreen],
    [spellbookStateScreenCases, assertSpellbookStateScreen],
    [constructionScreenCases, showTownConstructionScreen],
    [campaignScreenCases, assertCampaignScreen],
    [campaignDialogScreenCases, assertCampaignDialog],
    [commanderLevelScreenCases, assertCommanderLevelScreen],
    [campaignMediaScreenCases, assertCampaignMediaScreen],
    [troopManagementScreenCases, assertTroopManagementScreen],
    [hostedFlowScreenCases, assertHostedFlowScreen],
    [hostedAlertsScreenCases, assertHostedAlertsScreen],
    [hostedDeleteScreenCases, assertHostedDeleteScreen],
    [troopEquipmentScreenCases, assertTroopEquipmentScreen],
    [battleInspectionScreenCases, assertBattleInspectionScreen],
    [battleCameraScreenCases, assertBattleCameraScreen],
    [battleResultScreenCases, assertBattleResultScreen],
    [henchmanScreenCases, assertHenchmanScreen],
    [adventureLoadingScreenCases, assertAdventureLoadingScreen],
    [menuLaunchScreenCases, assertMenuLaunchScreen],
    [heroExchangeSplitScreenCases, assertHeroExchangeSplitScreen],
    [onlineLoginScreenCases, assertOnlineLoginScreen],
  ]

  for (const [cases, check] of suites) {
    for (const [screen] of cases) {
      checks.set(screen, check)
    }
  }

  return checks
}
