import type {
  EngineDownloadModule,
  PackageFetcher,
} from '../src/browser/engine-startup.types.mts'

export interface StartupHost {
  Module?: EngineDownloadModule
  fetch: PackageFetcher
  goonkEngineProgress?: unknown
  goonkTemporaryBoot?: { fail(error: unknown): void }
  goonkEngineStartupError?: unknown
}
