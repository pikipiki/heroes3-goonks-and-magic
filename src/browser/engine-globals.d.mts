import type { AudioModule } from './audio-recovery.mjs'
import type { AutosaveStatus } from './autosave.mjs'
import type { CampaignModule } from './campaign-dialog-form.mjs'
import type { SyncResult } from './asset-cache.mjs'
import type { FortificationPiece } from './battle-siege.mjs'
import type { TemporaryBoot } from './boot-screen.mjs'
import type { HillFortCommand } from './hill-fort.mjs'
import type { AssetLocation } from './resources.mjs'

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
  var Module:
    | (AudioModule & {
        readonly _vcmiMobileCommand?: (
          action: number,
          value: number,
          second: number,
          third: number,
          fourth: number,
          fifth: number,
        ) => void
        readonly _vcmiMobileHillFort?: HillFortCommand
        readonly _vcmiOnCanvasResize?: () => void
      } & CampaignModule &
        (MapPreviewTools | { readonly _vcmiMobilePreviewMap?: undefined }))
    | undefined
  var goonkAssetURLs: readonly AssetLocation[] | undefined
  var VCMI_WASM_URL: unknown
  var goonkAssetsReady: Promise<SyncResult | TemporaryInstall> | undefined
  var goonkCacheStats: SyncResult | undefined
  var goonkAutosaveStatus: AutosaveStatus | undefined
  var goonkHeroIconAtlas: HTMLCanvasElement | undefined
  var goonkMinimapAtlas: HTMLCanvasElement | undefined
  var goonkMinimapLevel: number | undefined
  var goonkMobileActive: boolean | undefined
  var goonkPortraitAtlas: HTMLCanvasElement | undefined
  var goonkPortraitIds: ReadonlyMap<number, number> | undefined
  var goonkPortraitVersion: number | undefined
  var goonkPrefetchLazyAsset: ((path: string) => Promise<void>) | undefined
  var goonkSiegeAtlas: HTMLCanvasElement | undefined
  var goonkSiegePieces: readonly FortificationPiece[] | undefined
  var goonkTemporaryBoot: TemporaryBoot | undefined
}
