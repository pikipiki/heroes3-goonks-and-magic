import type { AudioModule } from './audio-recovery.mjs'
import type { AutosaveStatus } from './autosave.mjs'
import type { CampaignModule } from './campaign-dialog-form.mjs'
import type { HillFortCommand } from './hill-fort.mjs'
import type { AssetLocation } from './resources.mjs'

interface MapPreviewTools {
  readonly _vcmiMobilePreviewMap: (path: number) => void
  readonly _malloc: (size: number) => number
  readonly _free: (pointer: number) => void
  readonly lengthBytesUTF8: (text: string) => number
  readonly stringToUTF8: (text: string, pointer: number, size: number) => void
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
  var goonkArtifactAtlas: HTMLCanvasElement | undefined
  var goonkArtifactIds: ReadonlyMap<number, number> | undefined
  var goonkAssetURLs: readonly AssetLocation[] | undefined
  var goonkAutosaveStatus: AutosaveStatus | undefined
  var goonkCreaturePreviewRects: ReadonlyMap<unknown, unknown> | undefined
  var goonkHeroIconAtlas: HTMLCanvasElement | undefined
  var goonkMinimapAtlas: HTMLCanvasElement | undefined
  var goonkMinimapLevel: number | undefined
  var goonkMobileActive: boolean | undefined
  var goonkPortraitAtlas: HTMLCanvasElement | undefined
  var goonkPortraitIds: ReadonlyMap<number, number> | undefined
  var goonkPortraitVersion: number | undefined
  var goonkPrefetchLazyAsset: ((path: string) => Promise<void>) | undefined
}
