export type EngineDownloadStatus = { loaded: number; total: number }

export type EngineDownloadModule = {
  dataFileDownloads?: Record<string, EngineDownloadStatus>
}

export type EnginePackageOptions = {
  module?: EngineDownloadModule
  fetcher?: typeof fetch
  timeoutMs?: number
  retries?: number
}
