import type { DiskMetadata, StorageMetadata } from './metadata.types.mts'

export interface DirectoryScan {
	readonly root: string
	readonly meta: DiskMetadata
	readonly entries: Record<string, StorageMetadata>
	readonly handles: Map<string, FileSystemFileHandle> | null
	changed: boolean
}

export interface MountedFileRequest {
	readonly path: string
	readonly lazy: boolean
}

export type MountedFile = StorageMetadata &
	({ readonly blob: File } | { readonly contents: Uint8Array<ArrayBuffer> })
