import type { AutosaveStatus } from './autosave.mjs'
import type { AssetLocation } from './resources.mjs'

declare global {
  var Module:
    | {
        readonly _vcmiMobileCommand?: (
          action: number,
          value: number,
          second: number,
          third: number,
          fourth: number,
          fifth: number,
        ) => void
      }
    | undefined
  var goonkAssetURLs: readonly AssetLocation[] | undefined
  var goonkAutosaveStatus: AutosaveStatus | undefined
  var goonkMinimapAtlas: HTMLCanvasElement | undefined
  var goonkMinimapLevel: number | undefined
  var goonkPortraitVersion: number | undefined
}
