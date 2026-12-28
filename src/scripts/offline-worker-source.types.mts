export interface OfflineWorkerRelease {
  id: string
  files: Readonly<Record<string, string>>
  htmlVersions: Readonly<Record<string, string>>
}
