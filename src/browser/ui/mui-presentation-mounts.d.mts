import type { BattleAimServices } from '../battle-aim.types.mjs'
import type { OnlineLobbyNoticeProps } from '../../components/online/OnlineLobbyNotice/OnlineLobbyNotice.types.js'
import type {
  CommanderSummaryFact,
  CommanderSummaryName,
} from '../../pages/CommanderSummary/mountCommanderSummary.types.js'
import type { TroopEquipmentOfferCopyProps } from '../../components/hero/TroopEquipmentOfferCopy/TroopEquipmentOfferCopy.types.js'
import type { HeroCampaignEffectsProps } from '../../components/hero/HeroCampaignEffects/HeroCampaignEffects.types.js'
import type { HeroArtifactSetBonusesProps } from '../../components/hero/HeroArtifactSetBonuses/HeroArtifactSetBonuses.types.js'
import type {
  OnlineRoomActionView,
  OnlineRoomEntryProps,
} from '../../components/online/OnlineRoomEntry/OnlineRoomEntry.types.js'
import type { CreatureExperienceProps } from '../../components/creature/CreatureExperience/CreatureExperience.types.js'
import type { CreatureInspectionDescriptionProps } from '../../components/creature/CreatureInspectionDescription/CreatureInspectionDescription.types.js'
import type { CreatureStatsProps } from '../../components/creature/CreatureStats/CreatureStats.types.js'
import type { RecruitAdviceTriggerProps } from '../../components/creature/RecruitAdviceTrigger/RecruitAdviceTrigger.types.js'
import type { RecruitCreaturePriceProps } from '../../components/creature/RecruitCreaturePrice/RecruitCreaturePrice.types.js'
import type {
  TownBuildingListFrameProps,
  TownBuildingSideInfo,
} from '../../pages/TownBuildingPresentation/TownBuildingPresentation.types.js'
import type { TownBuildingProjectProps } from '../../components/town/TownBuildingProject/TownBuildingProject.types.js'
import type { RecruitAmountSummaryProps } from '../../components/creature/RecruitAmountSummary/RecruitAmountSummary.types.js'
import type { BattleInspectionView } from '../battle-inspection.types.mjs'
import type { RecruitNarrativeProps } from '../../components/creature/RecruitNarrative/RecruitNarrative.types.js'
import type { CreatureSheetHeadingProps } from '../../components/creature/CreatureSheetHeading/CreatureSheetHeading.types.js'
import type { CreatureDetailTabsProps } from '../../components/creature/CreatureDetailTabs/CreatureDetailTabs.types.js'
import type { BuildingCompletedNoticeProps } from '../../components/town/BuildingCompletedNotice/BuildingCompletedNotice.types.js'
import type {
  OnlineScenarioRowView,
  PreviewScenario,
} from '../../components/online/OnlineScenarioRow/OnlineScenarioRow.types.js'
import type { CreatureUpgradesProps } from '../../components/creature/CreatureUpgrades/CreatureUpgrades.types.js'
import type { CommanderDockArtProps } from '../../components/hero/CommanderDockArt/CommanderDockArt.types.js'
import type { HostedMapRowCaptionProps } from '../../components/online/HostedMapRowCaption/HostedMapRowCaption.types.js'
import type { ScenarioPickerEmptyNoticeProps } from '../../components/online/ScenarioPickerEmptyNotice/ScenarioPickerEmptyNotice.types.js'
import type { HostedMapLoadingNoticeProps } from '../../components/online/HostedMapLoadingNotice/HostedMapLoadingNotice.types.js'
import type { HostedSavedSeatLabelProps } from '../../components/online/HostedSavedSeatLabel/HostedSavedSeatLabel.types.js'
import type { TemporaryBootStageContainerProps } from '../../containers/loading/TemporaryBootStageContainer/TemporaryBootStageContainer.types.js'
import type { TemporaryBootFailureProps } from '../../components/loading/TemporaryBootFailure/TemporaryBootFailure.types.js'
import type { PurchaseRecruitCalendarProps } from '../../components/town/PurchaseRecruitCalendar/PurchaseRecruitCalendar.types.js'
import type { PurchaseResourceItemProps } from '../../components/town/PurchaseResourceItem/PurchaseResourceItem.types.js'
import type { RecruitVariantChoice } from '../../components/creature/RecruitVariantCaption/RecruitVariantCaption.types.js'
import type { RecruitStockSummaryProps } from '../../components/creature/RecruitStockSummary/RecruitStockSummary.types.js'

export declare function showHostedMapRow(
  host: Element,
  props: HostedMapRowCaptionProps,
): void

export declare function showScenarioPickerEmptyNotice(
  host: Element,
  props: ScenarioPickerEmptyNoticeProps,
): void

export declare function showHostedMapLoadingNotice(
  host: Element,
  props: HostedMapLoadingNoticeProps,
): void

export declare function showHostedSavedSeatLabel(
  host: Element,
  props: HostedSavedSeatLabelProps,
): void

export declare function showTemporaryBootStage(
  host: Element,
  props: TemporaryBootStageContainerProps,
): void

export declare function showTemporaryBootFailure(
  host: Element,
  props: TemporaryBootFailureProps,
): void

export declare function showCreatureStats(
  host: Element,
  props: CreatureStatsProps,
): void

export declare function showRecruitAdviceTrigger(
  host: Element,
  props: RecruitAdviceTriggerProps,
): void

export declare function showRecruitCreaturePrice(
  host: Element,
  props: RecruitCreaturePriceProps,
): void

export declare function showRecruitAmountSummary(
  host: Element,
  props: RecruitAmountSummaryProps,
): void

export declare function showRecruitEconomy(
  host: Element,
  props: RecruitStockSummaryProps,
): void

export declare function showPurchaseResources(
  host: Element,
  resources: readonly PurchaseResourceItemProps[],
): void

export declare function showPurchaseRecruitCalendar(
  host: Element,
  props: PurchaseRecruitCalendarProps,
): void

export declare function showRecruitVariants(
  host: Element,
  choices: readonly RecruitVariantChoice[],
): void

export declare function showOnlineScenarioRows(
  host: Element,
  rows: readonly OnlineScenarioRowView[],
  preview: PreviewScenario,
): void

export declare function showOnlineInviteCandidates(
  host: Element,
  props: import('../../components/online/OnlineInviteCandidates/OnlineInviteCandidates.types.js').OnlineInviteCandidatesProps,
): void

export declare function showOnlineInviteSearch(
  host: Element,
  label: string,
): void

export declare function showOnlineScenarioSearch(
  host: Element,
  label: string,
): void

export declare function showOnlineMatchBody(
  host: Element,
  roster: import('../../components/online/OnlineMatchRoster/OnlineMatchRoster.types.js').OnlineMatchRosterProps,
): void

export declare function showOnlineMatchFooter(
  host: Element,
  footer: import('../../components/online/OnlineMatchFooter/OnlineMatchFooter.types.js').OnlineMatchFooterProps,
): void

export declare function showOnlineRoomEntry(
  host: Element,
  props: OnlineRoomEntryProps,
): void

export declare function showOnlineRoomAction(
  host: Element,
  props: OnlineRoomActionView,
): void

export declare function showCreatureExperience(
  host: Element,
  props: CreatureExperienceProps,
): void

export declare function showCreatureInspectionDescription(
  host: Element,
  props: CreatureInspectionDescriptionProps,
): void

export declare function showCreatureDetailTabs(
  host: Element,
  props: CreatureDetailTabsProps,
): void

export declare function showBuildingCompletion(
  host: Element,
  props: BuildingCompletedNoticeProps,
): void

export declare function showCreatureSheetHeading(
  host: Element,
  props: CreatureSheetHeadingProps,
): void

export declare function showRecruitNarrative(
  host: Element,
  props: RecruitNarrativeProps,
): void

export declare function showCreatureUpgrades(
  host: Element,
  props: CreatureUpgradesProps,
): void

export declare function showCommanderDockArt(
  host: Element,
  props: CommanderDockArtProps,
): void

export declare function showBattleInspectionSheet(
  host: Element,
  view: BattleInspectionView,
  paintCanvas: (canvas: HTMLCanvasElement) => void,
): void

export declare function showTownBuildingContent(
  host: Element,
  project: TownBuildingProjectProps | null,
  side: TownBuildingSideInfo,
): void

export declare function showTownBuildingListFrame(
  host: Element,
  props: TownBuildingListFrameProps,
): void

export declare function showTroopEquipmentOffer(
  host: Element,
  icon: number,
  copy: TroopEquipmentOfferCopyProps,
): void

export declare function showCommanderSummaryFacts(
  host: Element,
  facts: readonly CommanderSummaryFact[],
): void

export declare function showCommanderSummaryName(
  host: Element,
  summary: CommanderSummaryName,
): void

export declare function showExchangeToolbar(
  host: Element,
  props: import('../../components/exchange/ExchangeToolbar/ExchangeToolbar.types.js').ExchangeToolbarProps,
): void

export declare function showHeroArtifactSetBonuses(
  host: Element,
  props: HeroArtifactSetBonusesProps,
): void

export declare function showHeroSheetVitals(
  host: Element,
  props: import('../../components/hero/HeroSheetVitals/HeroSheetVitals.types.js').HeroSheetVitalsProps,
): void

export declare function showOnlineLobbyNotice(
  host: Element,
  props: OnlineLobbyNoticeProps,
): void

export declare function showHostedLibraryEmpty(
  host: Element,
  notice: string,
): void

export declare function showHostedLibraryStructure(
  host: Element,
  title: string,
): void

export declare function showHeroCampaignEffects(
  host: Element,
  props: HeroCampaignEffectsProps,
): void

export declare function showBattleAim(
  host: Element,
  services: BattleAimServices,
): void
