import type { AudioModule } from './audio-recovery.mjs'
import type { AutosaveStatus } from './autosave.mjs'
import type { AssetLocation } from './resources.mjs'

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
        readonly _vcmiOnCanvasResize?: () => void
      })
    | undefined
  var goonkAssetURLs: readonly AssetLocation[] | undefined
  var goonkAutosaveStatus: AutosaveStatus | undefined
  var goonkMinimapAtlas: HTMLCanvasElement | undefined
  var goonkMinimapLevel: number | undefined
  var goonkMobileActive: boolean | undefined
  var goonkPortraitAtlas: HTMLCanvasElement | undefined
  var goonkPortraitIds: ReadonlyMap<number, number> | undefined
  var goonkPortraitVersion: number | undefined
  var goonkPrefetchLazyAsset: ((path: string) => Promise<void>) | undefined
}
