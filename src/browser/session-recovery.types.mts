import type { EngineOrderSource } from './engine/engine-gate.types.mts'
import type { RecoveryInfo } from './recovery-progress.mts'
import type { SaveFiles } from './recovery-saves.mts'

export interface RecoveryWindow
  extends
    EngineOrderSource,
    Pick<Window, 'addEventListener' | 'dispatchEvent'> {
  readonly location: Pick<Location, 'href' | 'replace'>
  readonly history: {
    replaceState: (state: unknown, title: string, url: string) => void
  }
  readonly Module?:
    | (NonNullable<EngineOrderSource['Module']> & { readonly FS?: SaveFiles })
    | undefined
  readonly goonkHostedAlerts?: unknown
  goonkSessionRecovery?: RecoveryInfo | undefined
  readonly setInterval: (update: () => void, delay: number) => number
  readonly clearInterval: (timer: number) => void
}

export interface RecoveryEnvironment {
  readonly win?: RecoveryWindow
  readonly doc?: Document
}
