import type { ThievesGuildState } from './engine/thieves-guild-schema.mjs'
import type { BattleUnit } from './battle-state.mjs'
import type { MobileNativeFields } from './mobile-native-state.types.mjs'
import type { AutosaveStorage } from './runtime-scheduling.mjs'
import type { EngineDownloadModule } from './engine-startup.types.mjs'
import type { AudioModule } from './audio-recovery.mjs'
import type { AutosaveStatus } from './autosave.mjs'
import type { CampaignModule } from './engine/engine-texts.mjs'
import type { BattleObstacles } from './engine/engine-battle-obstacles.types.mjs'
import type { BattlePlanes } from './engine/engine-pictures.mjs'
import type { SyncResult } from './asset-cache.mjs'
import type { DialogRect } from './dialog-state.mjs'
import type { FortificationPiece } from './battle-siege.mjs'
import type { TemporaryBoot } from './boot-screen.mjs'
import type { GameMenuState } from './engine/game-menu-schema.mjs'
import type { HostedOptions } from './hosted-turn-notifications.mjs'
import type { HillFortCommand } from './hill-fort.mjs'
import type { NativeState, RecoveryInfo } from './recovery-progress.mjs'
import type { EngineFileSystem } from './lazy-assets.mjs'
import type { SaveFiles } from './recovery-saves.mjs'
import type { GameFiles } from './relief/spells/art/spell-art.types.mjs'
import type { AssetLocation } from './resources.mjs'

interface NativeBattleStack extends BattleUnit {
  readonly key?: string
  readonly armySlot?: number
  readonly eraSlot?: number
  readonly cloned?: boolean
  readonly remainingCasts?: number
  readonly remainingShots?: number
}

interface NativeResource {
  readonly id: number
  readonly key: string
  readonly name: string
  readonly scope: string
  readonly icon?: string
}

interface NativeCollections {
  readonly thievesGuild?: ThievesGuildState
  readonly battleUnits?: readonly NativeBattleStack[]
  readonly resourceTypes?: readonly NativeResource[]
}

type NativeWindow = NativeCollections &
  NativeState &
  GameMenuState &
  MobileNativeFields & {
    readonly mode?: string
    readonly day?: number
    readonly sessionState?: number
    readonly windowToken?: number
  }

interface EngineMemory {
  readonly HEAPU8: Uint8Array
  readonly _malloc: (size: number) => number
  readonly _free: (pointer: number) => void
}

interface OnlineTools extends EngineMemory {
  readonly _vcmiOnlineLogin?: (pointer: number, length: number) => void
  readonly _vcmiOnlineRoomAction?: (
    action: number,
    pointer: number,
    length: number,
  ) => void
}

interface MissingOnlineTools {
  readonly _vcmiOnlineLogin?: undefined
  readonly _vcmiOnlineRoomAction?: undefined
}

interface MapPreviewTools {
  readonly _vcmiMobilePreviewMap: (path: number) => void
  readonly _malloc: (size: number) => number
  readonly _free: (pointer: number) => void
  readonly lengthBytesUTF8: (text: string) => number
  readonly stringToUTF8: (text: string, pointer: number, size: number) => void
}

interface TemporaryInstall {
  readonly temporary: true
}

declare global {
  interface Navigator {
    readonly audioSession?: { type: string }
  }
  interface WindowEventMap {
    readonly 'goonk-state': CustomEvent<NativeWindow | null>
    readonly 'goonk-notice': CustomEvent<unknown>
    readonly 'goonk-autosave-status': CustomEvent<AutosaveStatus>
  }
  var Module:
    | (AudioModule &
        Partial<AutosaveStorage> & {
          readonly canvas?: HTMLCanvasElement
          readonly _vcmiMobileCommand?: (
            action: number,
            value: number,
            second: number,
            third: number,
            fourth: number,
            fifth: number,
          ) => void
          readonly _vcmiMobileEnable?: (mode: number) => void
          readonly _vcmiMobilePointer?: (
            left: number,
            top: number,
            action: number,
          ) => void
          readonly _vcmiMobilePan?: (right: number, down: number) => void
          readonly _vcmiMapRelief?: (wanted: number) => void
          readonly _vcmiMapReliefAck?: () => void
          readonly _vcmiWideBattle?: (wanted: number) => void
          readonly _vcmiShareObstacles?: (wanted: number) => void
          readonly _vcmiRaiseObstacles?: (first: number, second: number) => void
          readonly _vcmiJoinHostedMatch?: () => void
          readonly goonkTemporaryStorage?: boolean
          readonly _vcmiMobileHillFort?: HillFortCommand
          readonly FS?: SaveFiles &
            GameFiles &
            Partial<Pick<EngineFileSystem, 'writeFile'>> & {
              readonly readFile?: (path: string) => Uint8Array
            }
          readonly _vcmiOnCanvasResize?: () => void
          readonly _vcmiOnlineRoomAction?: unknown
        } & EngineDownloadModule &
        CampaignModule &
        (MapPreviewTools | { readonly _vcmiMobilePreviewMap?: undefined }) &
        (OnlineTools | MissingOnlineTools))
    | undefined
  var goonkArtifactAtlas: CanvasImageSource | undefined
  var goonkArtifactIds: ReadonlyMap<number, number> | undefined
  var goonkAssetURLs: readonly AssetLocation[] | undefined
  var VCMI_WASM_URL: unknown
  var goonkAssetsReady: Promise<SyncResult | TemporaryInstall> | undefined
  var goonkCacheStats: SyncResult | undefined
  var goonkBattleAtlas: CanvasImageSource | undefined
  var goonkBattleAtlasIds: ReadonlyMap<number, number> | undefined
  var goonkBattleObstacles: BattleObstacles | undefined
  var goonkBattlePlanes: BattlePlanes | null | undefined
  var goonkNativeWindowToken: number | undefined
  var goonkAutosaveStatus: AutosaveStatus | undefined
  var goonkCreaturePreviewRects:
    ReadonlyMap<string | number, DialogRect> | undefined
  var goonkVisitedObjectAtlas: HTMLCanvasElement | undefined
  var goonkEngineProgress:
    | {
        readonly loaded: number
        readonly total: number
        readonly attempt?: number
      }
    | undefined
  var goonkEngineStartupError: unknown
  var goonkGameMenuState:
    | {
        readonly muted: boolean
        readonly ready: boolean
        readonly native: NativeWindow
      }
    | undefined
  var goonkHostedAlerts: HostedOptions | undefined
  var goonkOnlineConfigured: boolean | undefined
  var goonkCreaturePreviewAtlas: CanvasImageSource | undefined
  var goonkCreaturePreviewVersion: number | undefined
  var goonkHeroIconAtlas: HTMLCanvasElement | undefined
  var goonkMinimapAtlas: HTMLCanvasElement | undefined
  var goonkMinimapLevel: number | undefined
  var goonkMapRelief: ArrayBuffer[] | undefined
  var goonkMobileActive: boolean | undefined
  var goonkMobileState: (NativeWindow & { readonly mode: string }) | undefined
  var goonkPortraitAtlas: HTMLCanvasElement | undefined
  var goonkPortraitIds: ReadonlyMap<number, number> | undefined
  var goonkPortraitVersion: number | undefined
  var goonkSessionRecovery: RecoveryInfo | undefined
  var goonkPrefetchLazyAsset: ((path: string) => Promise<void>) | undefined
  var goonkSiegeAtlas: HTMLCanvasElement | undefined
  var goonkSiegePieces: readonly FortificationPiece[] | undefined
  var goonkTemporaryBoot: TemporaryBoot | undefined
}
