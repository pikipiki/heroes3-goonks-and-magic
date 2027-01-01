import type { MapRequestState } from './lobby-map-request.mjs'
import type { LobbyState } from './engine/lobby-schema.mjs'
import type { BattleState } from './battle-state.mjs'
import type { HeroMagicState } from './battle-scene-actions.mjs'
import type { NativeDialogState } from './dialog-state.mjs'
import type {
  CreatureViewState,
  PreviewCreature,
} from './creature-view-state.mjs'
import type { TroopUnit } from './hero-sheet-data.mjs'
import type { TroopActionState } from './troop-actions.types.mjs'
import type { TownPressState } from './town-presses.mjs'
import type { MapPressState } from './map-presses.mjs'
import type { MobileOrderState } from './mobile-orders.types.mjs'
import type { MapOverview } from './map-overview.mjs'
import type { SceneActionsView } from './scene-actions.mjs'
import type { SceneTitleState } from './scene-texts.mjs'
import type { createTownBuildingMenu } from './town-building-menu.mjs'
import type { createMobileSpellbook } from './spellbook.mjs'
import type { finishedBuilding } from './screen-orders.mjs'
import type { createHeroEquipment } from './hero-equipment.mjs'

interface MobileNativeArmy {
  readonly id: number
  readonly name: string
  readonly needsLastStack?: boolean
  readonly slots?: readonly (TroopUnit | null)[]
}

interface NativePreview extends Omit<
  PreviewCreature,
  'previewAtlas' | 'previewKey'
> {
  readonly previewAtlas?: boolean
  readonly previewKey: string
}

type ControlState = Omit<SceneActionsView['state'], 'mode'>
type NativeTown = Omit<
  TownPressState & Parameters<typeof finishedBuilding>[0],
  'mode'
>
type NativeConstruction = Omit<
  Parameters<ReturnType<typeof createTownBuildingMenu>['update']>[0],
  'mode'
>
type NativeOrders = Omit<MobileOrderState, 'mode' | 'armies'>
type NativeMap = Omit<MapPressState, 'mode'>
type NativeHero = Omit<
  Parameters<ReturnType<typeof createHeroEquipment>['update']>[0],
  'armies' | 'mode'
>

export type MobileNativeFields = BattleState &
  HeroMagicState &
  NativeDialogState &
  NativeConstruction &
  Omit<CreatureViewState, 'previewUnits'> &
  Pick<MapRequestState, 'wogOptions' | 'difficulty'> &
  Pick<LobbyState, 'wogOptionsEditable'> &
  NativeTown &
  NativeMap &
  NativeHero &
  NativeOrders &
  ControlState &
  Omit<SceneTitleState, 'previewUnits' | 'mode'> &
  Pick<TroopActionState, 'troopDeployment'> &
  Parameters<ReturnType<typeof createMobileSpellbook>['update']>[0] & {
    readonly spellbook?: NonNullable<MobileOrderState['spellbook']> & {
      readonly inCombat?: boolean
    }
    readonly armies?: readonly MobileNativeArmy[]
    readonly previewUnits?: readonly NativePreview[]
    readonly mapOverview?: MapOverview | null
    readonly focus?: { readonly x: number; readonly y: number }
    readonly recruitAmount?: number
    readonly recruitMaximum?: number
    readonly armyTownId?: number
    readonly onlineTurnMinutes?: number
    readonly openTownHall?: boolean
  }
