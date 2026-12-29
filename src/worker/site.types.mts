export interface OfflineRelease {
  readonly id: string
  readonly files: Readonly<Record<string, string>>
  readonly htmlVersions: Readonly<Record<string, string>>
}

export interface OfflineImage {
  readonly url: string
  readonly path: string
  readonly size: number
}

export type ResolveWorkerUrl = (file: string) => URL

export interface CacheContext {
  readonly name: string
  readonly files: ReadonlyMap<string, string>
  readonly fileUrl: ResolveWorkerUrl
}

export interface NotificationWords {
  readonly title: string
  readonly encounter: string
  readonly turn: string
}
