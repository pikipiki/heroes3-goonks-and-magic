export interface NativeWindow {
  readonly mode?: string
  readonly rect?: { readonly w: number; readonly h: number }
}

export interface HandoffOptions {
  readonly finish: () => void
  readonly schedule?: (callback: () => void) => unknown
}

export interface BootStage {
  readonly isDeterminate: () => boolean
  readonly showData: () => void
  readonly rename: (title: string) => void
  readonly describe: (detail: string) => void
  readonly paint: (progressValue: number, loaded: number) => void
}
