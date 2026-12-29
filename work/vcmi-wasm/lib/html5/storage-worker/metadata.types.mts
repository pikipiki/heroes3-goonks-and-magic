export interface StorageMetadata {
	timestamp: Date
	mode: number
	isDir: boolean
	length: number
}

export interface DiskMetadata {
	readonly nodes: Record<string, unknown>
	readonly [key: string]: unknown
}

export interface RootDirectory {
	readonly dir: FileSystemDirectoryHandle
	readonly meta: DiskMetadata
}
