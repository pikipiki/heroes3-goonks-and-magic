import type { StorageMetadata } from './metadata.types.mts'

export interface StorageLocation {
	readonly root: string
	readonly path: string
}

export interface ReadSlice extends StorageLocation {
	readonly offset: number
	readonly length: number | undefined
}

export interface WriteSlice extends StorageLocation {
	readonly offset: number
	readonly contents: Uint8Array<ArrayBufferLike> | null
	readonly timestamp: Date
	readonly mode: number
	readonly fileSize: number | undefined
}

export interface StoredRead {
	readonly contents: Uint8Array<ArrayBuffer>
	readonly read: number
}

export interface StorageDirectoryEntry {
	readonly dir: FileSystemDirectoryHandle
	readonly name: string
}

export interface StoredFile extends Pick<
	StorageMetadata,
	'timestamp' | 'mode'
> {
	readonly blob: File
}
