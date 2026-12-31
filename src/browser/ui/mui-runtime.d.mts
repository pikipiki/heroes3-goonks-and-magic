export * from './asset-loading-runtime.mjs'
export * from './troop-presentation-runtime.mjs'
export * from './hosted-presentation-runtime.mjs'

export { readMessage } from '../../i18n/messages'
export * from './mui-presentation-mounts.mjs'

import type { ExchangeSummaryView } from '../exchange-summary-view.types.mjs'
import type {
  ConfirmationOptions,
  FieldOptions,
  MaterialField,
} from './material-components.types.mjs'

import type { BattleLastSpellLabelProps } from '../../components/battle/BattleLastSpellLabel/BattleLastSpellLabel.types.js'
import type { HeroRosterScrollButtonProps } from '../../components/hero/HeroRosterScrollButton/HeroRosterScrollButton.types.js'
import type { AdventureLoadingMessageProps } from '../../components/loading/AdventureLoadingMessage/AdventureLoadingMessage.types.js'
import type { TroopEquipmentCurrentProps } from '../../components/hero/TroopEquipmentCurrent/TroopEquipmentCurrent.types.js'
import type { CommanderTreeViewProps } from '../../components/hero/CommanderTreeView/CommanderTreeView.types.js'
import type { TownBuildingDockProps } from '../../components/town/TownBuildingDock/TownBuildingDock.types.js'
import type { TownBuildingDetailProps } from '../../components/town/TownBuildingDetail/TownBuildingDetail.types.js'
import type { TownBuildingListProps } from '../../components/town/TownBuildingList/TownBuildingList.types.js'
import type { CreatureAdviceContentProps } from '../../components/creature/CreatureAdviceContent/CreatureAdviceContent.types.js'
import type { GameCalendarLabelsProps } from '../../components/layout/GameCalendarLabels/GameCalendarLabels.types.js'
import type { CreatureRankDetailsProps } from '../../components/creature/CreatureRankDetails/CreatureRankDetails.types.js'
import type { CreatureRankPreviewContainerProps } from '../../containers/creature/CreatureRankPreviewContainer/CreatureRankPreviewContainer.types.js'
import type { CaveBuilderShellProps } from '../../components/town/CaveBuilderShell/CaveBuilderShell.types.js'
import type { BattleResultServices } from '../battle-result.mjs'
import type { BlacksmithServices } from '../blacksmith.types.mjs'
import type { CampaignCatalogueServices } from '../campaign-catalogue.types.mjs'
import type { CampaignSetupServices } from '../campaign-setup-actions.types.mjs'
import type { HillFortServices } from '../hill-fort.mjs'
import type { GameMenuServices } from '../game-menu-screen.types.mjs'
import type { HostedJoinFormServices } from '../hosted-join-form.types.mjs'
import type { HomeServices } from '../home-screen.types.mjs'
import type { LobbyServices } from '../lobby-setup.types.mjs'
import type { MageGuildServices } from '../mage-guild.mjs'
import type { MarketServices } from '../marketplace.mjs'
import type { TavernServices } from '../mobile-tavern.mjs'
import type { MithrilServices } from '../mithril-enhancements.mjs'
import type { OnlineLoginServices } from '../online-login.mjs'
import type { ProgressionServices } from '../progression-choices.mjs'
import type { SessionRecoveryServices } from '../recovery-dialog.types.mjs'
import type { RecruitmentBatchServices } from '../recruitment-batch.mjs'
import type { RecruitmentHallServices } from '../recruitment-hall-session.types.mjs'
import type { SavedGamesServices } from '../saved-games.types.mjs'
import type { SpellbookServices } from '../spellbook.mjs'
import type { StorageServices } from '../storage-cleanup.types.mjs'
import type { ThievesGuildServices } from '../thieves-guild-view.mjs'
import type { WeeklyRecruitsServices } from '../weekly-recruits.mjs'
import type { HeroArmyDockSourceProps } from '../../components/hero/HeroArmyDock/HeroArmyDock.types'
import type { HeroArmyPanelProps } from '../../components/hero/HeroArmyPanel/HeroArmyPanel.types'
import type { ArmyUpgradePageProps } from '../../pages/ArmyUpgradePage/ArmyUpgradePage.types'

export declare function showBattleLastSpellLabel(
  host: Element,
  props: BattleLastSpellLabelProps,
): void

export declare function showHeroRosterScrollButton(
  host: Element,
  props: HeroRosterScrollButtonProps,
): void

export declare function showAdventureLoadingMessage(
  host: Element,
  props: AdventureLoadingMessageProps,
): void

export declare function showTroopEquipmentCurrent(
  host: Element,
  props: TroopEquipmentCurrentProps,
): void

export declare function showCommanderTree(
  host: Element,
  props: CommanderTreeViewProps,
): void

export declare function showArmyUpgradePage(
  host: Element,
  props: ArmyUpgradePageProps,
): void

export declare function showHeroArmyDock(
  host: Element,
  props: HeroArmyDockSourceProps,
): void

export declare function showHeroArmyPanel(
  host: Element,
  props: HeroArmyPanelProps,
): void

export declare function renderMaterialNodes(
  target: Element,
  nodes: readonly Node[],
  options?: { readonly stable?: boolean },
): void
export declare function disposeMaterialRoot(
  host: Element | null,
  restoreDom?: boolean,
): void
export declare function syncMaterialFields(root: Element): void
export declare function createMaterialElement<
  Tag extends keyof HTMLElementTagNameMap,
>(
  tag: Tag,
  options?: { readonly className?: string },
): HTMLElementTagNameMap[Tag]
export declare function createMaterialField(
  options?: FieldOptions,
): MaterialField
export declare function detachMaterialPanel(panel: ChildNode, owner: Node): void
export declare function requestMaterialConfirmation(
  options: ConfirmationOptions,
): Promise<boolean>
export declare function requestMaterialNotice(options: {
  readonly container?: Element
  readonly title: string
  readonly message: string
  readonly closeLabel?: string
}): Promise<void>

export interface MaterialSelectOptions {
  readonly select?: HTMLSelectElement
  readonly label: string
  readonly value: string
  readonly disabled?: boolean
  readonly direction?: 'auto' | 'down' | 'up'
  readonly options: readonly {
    readonly value: string
    readonly label: string
    readonly icon?: string
    readonly literal?: boolean
    readonly disabled?: boolean
  }[]
  readonly onChange: (value: string) => void
}

export declare function renderMaterialSelect(
  host: Element,
  options: MaterialSelectOptions,
): void

export interface MaterialMenuOptions {
  readonly anchor: HTMLButtonElement
  readonly container: Element | null
  readonly role: string
  readonly label: string | null | (() => string | null)
  readonly className?: string
  readonly placement?: string | undefined
  readonly onClose: () => void
}

export interface MaterialMenu {
  readonly list: HTMLElement
  readonly show: () => void
  readonly close: () => void
  readonly dispose: () => void
}

export declare function createMaterialMenu(
  host: Element,
  options: MaterialMenuOptions,
): MaterialMenu

export interface MaterialDialogOptions {
  readonly container?: Element
  readonly transitionDuration?: number | undefined
  readonly onClose?: (event: unknown, reason: string) => void
}

export interface MaterialDialogBoundary {
  readonly anchor: Comment | null
  readonly open: boolean
  readonly setOpen: (open: boolean) => void
  readonly update: (options: MaterialDialogOptions) => void
  readonly dispose: () => void
}

export declare function createMaterialDialogBoundary(
  root: HTMLElement,
  options?: MaterialDialogOptions,
): MaterialDialogBoundary
export declare function isMaterialNodeAlive(node: Node): boolean

export declare function updateScreen(update: () => void): void

export declare function showBattleResult(
  host: Element,
  services: BattleResultServices,
): void
export declare function showCampaignSetup(
  host: Element,
  services: CampaignSetupServices,
): void
export declare function showCampaignCatalogue(
  host: Element,
  services: CampaignCatalogueServices,
): void
export declare function showGameMenu(
  host: Element,
  services: GameMenuServices,
): void
export declare function showHome(host: Element, services: HomeServices): void
export declare function showLaunchStatus(
  host: Element,
  services: HomeServices,
): void
export declare function showBuilderLauncher(
  host: Element,
  onOpen: () => void,
): void
export declare function showCaveBuilderShell(
  host: Element,
  services: CaveBuilderShellProps,
): void
export declare function showMithril(
  host: Element,
  services: MithrilServices,
): void

export declare function showHostedJoinForm(
  host: Element,
  services: HostedJoinFormServices,
): void
export declare function showOnlineLogin(
  host: Element,
  services: OnlineLoginServices,
): void
export declare function showSavedGames(
  host: Element,
  services: SavedGamesServices,
): void
export declare function showLobby(host: Element, services: LobbyServices): void
export declare function showMageGuild(
  host: Element,
  services: MageGuildServices,
): void
export declare function showMarket(
  host: Element,
  services: MarketServices,
): void
export declare function showThievesGuild(
  host: Element,
  services: ThievesGuildServices,
): void
export declare function showBlacksmith(
  host: Element,
  services: BlacksmithServices,
): void
export declare function showSessionRecovery(
  host: Element,
  services: SessionRecoveryServices,
): void
export declare function showStorage(
  host: Element,
  services: StorageServices,
): void
export declare function showTavern(
  host: Element,
  services: TavernServices,
): void
export declare function showHillFort(
  host: Element,
  services: HillFortServices,
): void
export declare function showWeeklyRecruits(
  host: Element,
  services: WeeklyRecruitsServices,
): void
export declare function showSpellbook(
  host: Element,
  services: SpellbookServices,
): void
export declare function showProgression(
  host: Element,
  services: ProgressionServices,
): void
export declare function showRecruitmentHall(
  host: Element,
  services: RecruitmentHallServices,
): void
export declare function showRecruitmentBatch(
  host: Element,
  services: RecruitmentBatchServices,
): void

export declare function showGameCalendarLabels(
  calendar: Element,
  labels: GameCalendarLabelsProps,
): void

export declare function showCreatureRankDetails(
  host: Element,
  props: CreatureRankDetailsProps,
): void

export declare function showCreatureRankPreview(
  host: Element,
  props: CreatureRankPreviewContainerProps,
): void

export declare function showCreatureAdviceContent(
  host: Element,
  props: CreatureAdviceContentProps,
): void

export declare function showTownBuildingList(
  host: Element,
  props: TownBuildingListProps,
): void

export declare function showTownBuildingDetail(
  host: Element,
  props: TownBuildingDetailProps,
): void

export declare function showTownBuildingDock(
  host: Element,
  props: TownBuildingDockProps,
): void

export declare function showExchangeSummary(
  host: Element,
  props: ExchangeSummaryView,
): void
