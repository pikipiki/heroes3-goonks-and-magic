export type EngineDownloadStatus = { loaded: number; total: number }

export type EngineDownloadModule = {
  dataFileDownloads?: Record<string, EngineDownloadStatus>
}

export type EnginePackageOptions = {
  module?: EngineDownloadModule
  fetcher?: PackageFetcher
  timeoutMs?: number
  retries?: number
}

export type PackageRead =
  | { done: true; value?: Uint8Array | undefined }
  | { done?: false; value: Uint8Array }

export interface PackageResponse {
  readonly ok: boolean
  readonly status: number
  readonly body: { getReader(): { read(): Promise<PackageRead> } } | null
}

export type PackageRequest = {
  signal: AbortSignal
  cache: 'reload' | 'default'
}

export type PackageFetcher = (
  name: string,
  request: PackageRequest,
) => Promise<PackageResponse>
