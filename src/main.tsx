import { AdventureLoadingMessage } from './components/loading/AdventureLoadingMessage/AdventureLoadingMessage'
import { TroopEquipmentCurrent } from './components/hero/TroopEquipmentCurrent/TroopEquipmentCurrent'
import { CommanderTreeToolbar } from './components/hero/CommanderTreeView/CommanderTreeToolbar'
import { CommanderTreeView } from './components/hero/CommanderTreeView/CommanderTreeView'
import { HeroArmyDockFromSource } from './components/hero/HeroArmyDock/HeroArmyDock'
import { HeroArmyPanel } from './components/hero/HeroArmyPanel/HeroArmyPanel'
import { ArmyUpgradePage } from './pages/ArmyUpgradePage/ArmyUpgradePage'
import { CaveBuilderLauncher } from './components/town/CaveBuilderLauncher/CaveBuilderLauncher'
import { CaveBuilderShell } from './components/town/CaveBuilderShell/CaveBuilderShell'
import { HostedJoinForm } from './components/online/HostedJoinForm/HostedJoinForm'
import { BattleResultPage } from './pages/BattleResultPage/BattleResultPage'
import { BlacksmithPage } from './pages/BlacksmithPage/BlacksmithPage'
import { CampaignCataloguePage } from './pages/CampaignCataloguePage/CampaignCataloguePage'
import { CampaignSetupPage } from './pages/CampaignSetupPage/CampaignSetupPage'
import { GameMenuPage } from './pages/GameMenuPage/GameMenuPage'
import { HillFortPage } from './pages/HillFortPage/HillFortPage'
import { HomePage } from './pages/HomePage/HomePage'
import { LaunchStatusPage } from './pages/LaunchStatusPage/LaunchStatusPage'
import { LobbyPage } from './pages/LobbyPage/LobbyPage'
import { MageGuildPage } from './pages/MageGuildPage/MageGuildPage'
import { MarketPage } from './pages/MarketPage/MarketPage'
import { MithrilPage } from './pages/MithrilPage/MithrilPage'
import { OnlineLoginPage } from './pages/OnlineLoginPage/OnlineLoginPage'
import { ProgressionPage } from './pages/ProgressionPage/ProgressionPage'
import { RecruitmentBatchPage } from './pages/RecruitmentBatchPage/RecruitmentBatchPage'
import { RecruitmentHallPage } from './pages/RecruitmentHallPage/RecruitmentHallPage'
import { SavedGamesPage } from './pages/SavedGamesPage/SavedGamesPage'
import { SessionRecoveryPage } from './pages/SessionRecoveryPage/SessionRecoveryPage'
import { SpellbookPage } from './pages/SpellbookPage/SpellbookPage'
import { StoragePage } from './pages/StoragePage/StoragePage'
import { TavernPage } from './pages/TavernPage/TavernPage'
import { ThievesGuildPage } from './pages/ThievesGuildPage/ThievesGuildPage'
import { WeeklyRecruitsPage } from './pages/WeeklyRecruitsPage/WeeklyRecruitsPage'
import { renderScreen } from './ui/runtime.mjs'
import { CreatureAdviceContent } from './components/creature/CreatureAdviceContent/CreatureAdviceContent'
import { GameCalendarLabels } from './components/layout/GameCalendarLabels/GameCalendarLabels'
import { CreatureRankPreviewContainer } from './containers/creature/CreatureRankPreviewContainer/CreatureRankPreviewContainer'
import { TownBuildingDock } from './components/town/TownBuildingDock/TownBuildingDock'
import { TownBuildingDetail } from './components/town/TownBuildingDetail/TownBuildingDetail'
import { TownBuildingList } from './components/town/TownBuildingList/TownBuildingList'

import type { AdventureLoadingMessageProps } from './components/loading/AdventureLoadingMessage/AdventureLoadingMessage.types'
import type { TroopEquipmentCurrentProps } from './components/hero/TroopEquipmentCurrent/TroopEquipmentCurrent.types'
import type { CommanderTreeViewProps } from './components/hero/CommanderTreeView/CommanderTreeView.types'
import type { TownBuildingDockProps } from './components/town/TownBuildingDock/TownBuildingDock.types'
import type { TownBuildingDetailProps } from './components/town/TownBuildingDetail/TownBuildingDetail.types'
import type { TownBuildingListProps } from './components/town/TownBuildingList/TownBuildingList.types'
import type { CreatureAdviceContentProps } from './components/creature/CreatureAdviceContent/CreatureAdviceContent.types'
import type { GameCalendarLabelsProps } from './components/layout/GameCalendarLabels/GameCalendarLabels.types'
import type { CreatureRankPreviewContainerProps } from './containers/creature/CreatureRankPreviewContainer/CreatureRankPreviewContainer.types'
import type { CaveBuilderShellProps } from './components/town/CaveBuilderShell/CaveBuilderShell.types'
import type { BattleResultServices } from './browser/battle-result.mjs'
import type { BlacksmithServices } from './browser/blacksmith.types.mjs'
import type { CampaignCatalogueServices } from './browser/campaign-catalogue.types.mjs'
import type { CampaignSetupServices } from './browser/campaign-setup-actions.types.mjs'
import type { GameMenuServices } from './browser/game-menu-screen.types.mjs'
import type { HillFortServices } from './browser/hill-fort.mjs'
import type { HostedJoinFormServices } from './browser/hosted-join-form.types.mjs'
import type { HomeServices } from './browser/home-screen.types.mjs'
import type { LobbyServices } from './browser/lobby-setup.types.mjs'
import type { MageGuildServices } from './browser/mage-guild.mjs'
import type { MarketServices } from './browser/marketplace.mjs'
import type { MithrilServices } from './browser/mithril-enhancements.mjs'
import type { TavernServices } from './browser/mobile-tavern.mjs'
import type { OnlineLoginServices } from './browser/online-login.mjs'
import type { ProgressionServices } from './browser/progression-choices.mjs'
import type { SessionRecoveryServices } from './browser/recovery-dialog.types.mjs'
import type { RecruitmentBatchServices } from './browser/recruitment-batch.mjs'
import type { RecruitmentHallServices } from './browser/recruitment-hall-session.types.mjs'
import type { SavedGamesServices } from './browser/saved-games.types.mjs'
import type { SpellbookServices } from './browser/spellbook.mjs'
import type { StorageServices } from './browser/storage-cleanup.types.mjs'
import type { ThievesGuildServices } from './browser/thieves-guild-view.mjs'
import type { WeeklyRecruitsServices } from './browser/weekly-recruits.mjs'
import type { HeroArmyDockSourceProps } from './components/hero/HeroArmyDock/HeroArmyDock.types'
import type { HeroArmyPanelProps } from './components/hero/HeroArmyPanel/HeroArmyPanel.types'
import type { ArmyUpgradePageProps } from './pages/ArmyUpgradePage/ArmyUpgradePage.types'

export * from './ui/runtime.mjs'
export { readMessage } from './i18n/messages'

export function showAdventureLoadingMessage(
  host: Element,
  props: AdventureLoadingMessageProps,
): void {
  renderScreen(host, <AdventureLoadingMessage {...props} />)
}

export function showTroopEquipmentCurrent(
  host: Element,
  props: TroopEquipmentCurrentProps,
): void {
  renderScreen(host, <TroopEquipmentCurrent {...props} />)
}

export function showCommanderTree(
  host: Element,
  props: CommanderTreeViewProps,
): void {
  const { toolbarHost, toolbar } = props
  if (toolbarHost) {
    renderScreen(toolbarHost, <CommanderTreeToolbar {...toolbar} />)
  }

  renderScreen(host, <CommanderTreeView {...props} />)
}

export function showArmyUpgradePage(
  host: Element,
  props: ArmyUpgradePageProps,
): void {
  renderScreen(host, <ArmyUpgradePage {...props} />)
}

export function showHeroArmyDock(
  host: Element,
  props: HeroArmyDockSourceProps,
): void {
  renderScreen(host, <HeroArmyDockFromSource {...props} />)
}

export function showHeroArmyPanel(
  host: Element,
  props: HeroArmyPanelProps,
): void {
  renderScreen(host, <HeroArmyPanel {...props} />)
}

export function showBattleResult(
  host: Element,
  services: BattleResultServices,
): void {
  renderScreen(host, <BattleResultPage services={services} />)
}

export function showCampaignCatalogue(
  host: Element,
  services: CampaignCatalogueServices,
): void {
  renderScreen(host, <CampaignCataloguePage services={services} />)
}

export function showCampaignSetup(
  host: Element,
  services: CampaignSetupServices,
): void {
  renderScreen(host, <CampaignSetupPage services={services} />)
}

export function showGameMenu(host: Element, services: GameMenuServices): void {
  renderScreen(host, <GameMenuPage services={services} />)
}

export function showHome(host: Element, services: HomeServices): void {
  renderScreen(host, <HomePage services={services} />)
}

export function showLaunchStatus(host: Element, services: HomeServices): void {
  renderScreen(host, <LaunchStatusPage services={services} />)
}

export function showSavedGames(
  host: Element,
  services: SavedGamesServices,
): void {
  renderScreen(host, <SavedGamesPage services={services} />)
}

export function showLobby(host: Element, services: LobbyServices): void {
  renderScreen(host, <LobbyPage services={services} />)
}

export function showMageGuild(
  host: Element,
  services: MageGuildServices,
): void {
  renderScreen(host, <MageGuildPage services={services} />)
}

export function showMarket(host: Element, services: MarketServices): void {
  renderScreen(host, <MarketPage services={services} />)
}

export function showHostedJoinForm(
  host: Element,
  services: HostedJoinFormServices,
): void {
  renderScreen(host, <HostedJoinForm services={services} />)
}

export function showOnlineLogin(
  host: Element,
  services: OnlineLoginServices,
): void {
  renderScreen(host, <OnlineLoginPage services={services} />)
}

export function showThievesGuild(
  host: Element,
  services: ThievesGuildServices,
): void {
  renderScreen(host, <ThievesGuildPage services={services} />)
}

export function showBlacksmith(
  host: Element,
  services: BlacksmithServices,
): void {
  renderScreen(host, <BlacksmithPage services={services} />)
}

export function showSessionRecovery(
  host: Element,
  services: SessionRecoveryServices,
): void {
  renderScreen(host, <SessionRecoveryPage services={services} />)
}

export function showStorage(host: Element, services: StorageServices): void {
  renderScreen(host, <StoragePage services={services} />)
}

export function showTavern(host: Element, services: TavernServices): void {
  renderScreen(host, <TavernPage services={services} />)
}

export function showMithril(host: Element, services: MithrilServices): void {
  renderScreen(host, <MithrilPage services={services} />)
}

export function showBuilderLauncher(host: Element, onOpen: () => void): void {
  renderScreen(host, <CaveBuilderLauncher onOpen={onOpen} />)
}

export function showCaveBuilderShell(
  host: Element,
  services: CaveBuilderShellProps,
): void {
  renderScreen(host, <CaveBuilderShell {...services} />)
}

export function showHillFort(host: Element, services: HillFortServices): void {
  renderScreen(host, <HillFortPage services={services} />)
}

export function showWeeklyRecruits(
  host: Element,
  services: WeeklyRecruitsServices,
): void {
  renderScreen(host, <WeeklyRecruitsPage services={services} />)
}

export function showSpellbook(
  host: Element,
  services: SpellbookServices,
): void {
  renderScreen(host, <SpellbookPage services={services} />)
}

export function showProgression(
  host: Element,
  services: ProgressionServices,
): void {
  renderScreen(host, <ProgressionPage services={services} />)
}

export function showRecruitmentHall(
  host: Element,
  services: RecruitmentHallServices,
): void {
  renderScreen(host, <RecruitmentHallPage services={services} />)
}

export function showRecruitmentBatch(
  host: Element,
  services: RecruitmentBatchServices,
): void {
  renderScreen(host, <RecruitmentBatchPage services={services} />)
}

export function showGameCalendarLabels(
  calendar: Element,
  labels: GameCalendarLabelsProps,
): void {
  renderScreen(calendar, <GameCalendarLabels {...labels} />)
}

export function showCreatureRankPreview(
  host: Element,
  props: CreatureRankPreviewContainerProps,
): void {
  renderScreen(host, <CreatureRankPreviewContainer {...props} />)
}

export function showCreatureAdviceContent(
  host: Element,
  props: CreatureAdviceContentProps,
): void {
  renderScreen(host, <CreatureAdviceContent {...props} />)
}

export function showTownBuildingList(
  host: Element,
  props: TownBuildingListProps,
): void {
  renderScreen(host, <TownBuildingList {...props} />)
}

export function showTownBuildingDetail(
  host: Element,
  props: TownBuildingDetailProps,
): void {
  renderScreen(host, <TownBuildingDetail {...props} />)
}

export function showTownBuildingDock(
  host: Element,
  props: TownBuildingDockProps,
): void {
  renderScreen(host, <TownBuildingDock {...props} />)
}

export {
  showPurchaseRecruitCalendar,
  showPurchaseResources,
  showRecruitEconomy,
  showRecruitVariants,
} from './pages/RecruitmentPresentation/mountRecruitmentPresentation'

export * from './pages/HostedPresentations/mountHostedPresentations'

export * from './pages/TemporaryBootPresentation/mountTemporaryBootPresentation'

export { showExchangeSummary } from './pages/ExchangePresentation/mountExchangeSummary'

export {
  showBattleLastSpellLabel,
  showHeroRosterScrollButton,
} from './pages/SceneControls/mountSceneControls'

export {
  showCommanderSummaryFacts,
  showCommanderSummaryName,
} from './pages/CommanderSummary/mountCommanderSummary'

export * from './pages/HostedLibrary/mountHostedLibrary'

export { showOnlineLobbyNotice } from './pages/OnlineLobbyPresentation/mountOnlineLobbyNotice'

export { showTroopEquipmentOffer } from './pages/TroopEquipmentInventory/mountTroopEquipmentOffer'
