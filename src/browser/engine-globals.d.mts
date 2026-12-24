import type { AutosaveStatus } from './autosave.mjs'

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
  var goonkAutosaveStatus: AutosaveStatus | undefined
  var goonkMinimapAtlas: HTMLCanvasElement | undefined
  var goonkMinimapLevel: number | undefined
}
