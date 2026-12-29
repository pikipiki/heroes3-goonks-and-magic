export interface FilesystemSyncProgress {
	readonly begin: () => void
	readonly update: (progress: unknown, type: unknown, file?: unknown) => void
	readonly finish: () => void
}

declare global {
	var fsSyncProgress: FilesystemSyncProgress
}
