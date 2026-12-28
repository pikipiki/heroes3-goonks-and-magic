export interface EngineDownloadProgress {
  readonly loaded: number
  readonly total: number
}

export interface EngineDownloadModule {
  dataFileDownloads?: Record<string, EngineDownloadProgress>
}

export interface EngineStartupOptions {
  readonly module?: EngineDownloadModule
  readonly fetcher?: (url: string, init: RequestInit) => Promise<Response>
  readonly timeoutMs?: number
  readonly retries?: number
}
