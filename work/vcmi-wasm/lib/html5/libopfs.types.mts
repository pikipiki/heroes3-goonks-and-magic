import type { OpfsWorker } from './opfs-bridge.types.mts'

export type SyncDestination = 'local' | 'remote'
export type TransferMode = 'directory' | 'files' | 'zip'
export type Completion = (error?: unknown) => void
export type TransportResult = (error: unknown, result?: unknown) => void
export type SnapshotResult = (error: unknown, snapshot?: Snapshot) => void
export type EntryResult = (error: unknown, entry?: FileEntry) => void

export interface FileEntry {
	readonly timestamp: Date
	readonly mode: number
	readonly contents?: Uint8Array<ArrayBufferLike> | undefined
	readonly blob?: Blob | undefined
	readonly isDir?: boolean
	readonly length?: number
	readonly path?: string
}

export interface SnapshotEntry {
	readonly timestamp: Date
	readonly isDir?: boolean
	readonly path?: string
}

export interface Snapshot {
	readonly type: SyncDestination
	readonly entries: Record<string, SnapshotEntry>
}

export interface Mount {
	readonly mountpoint: string
	readonly opts: {
		readonly root: string
		readonly folder?: string
		readonly autoPersist?: boolean
	}
	opfsPersistState?: 0 | 'queued' | 'opfs' | 'again'
}

export interface SyncRequest {
	readonly populate: boolean
	readonly callback: Completion
}

export interface SyncQueue {
	active: boolean
	readonly delayed: SyncRequest[]
}

export interface MemNode {
	readonly mount: Mount
	node_ops: NodeOps
	stream_ops: StreamOps
	memfs_stream_ops?: StreamOps
	opfs_mount?: Mount
	isModified?: boolean
	contents?: Uint8Array<ArrayBufferLike>
	goonkMaterialize?: () => void
}

export interface MemStream {
	readonly node: MemNode
}

export interface NodeOps {
	mknod: (
		parent: MemNode,
		name: string,
		mode: number,
		device: number,
	) => MemNode
	rmdir: (...args: unknown[]) => unknown
	symlink: (...args: unknown[]) => unknown
	unlink: (...args: unknown[]) => unknown
	rename: (...args: unknown[]) => unknown
}

export interface StreamOps {
	write: (
		stream: MemStream,
		buffer: Uint8Array<ArrayBufferLike>,
		offset: number,
		length: number,
		position: number,
		canOwn: boolean,
	) => number
	close?: (stream: MemStream) => void
}

export interface UploadFile {
	readonly arrayBuffer: () => Promise<ArrayBuffer>
	readonly targetPath: string
	readonly size: number
}

export interface ZipEntry {
	readonly arrayBuffer: () => Promise<ArrayBuffer>
	readonly name: string
	readonly size: number
	readonly isDirectory: boolean
}

export interface NativeOpfs {
	readonly required: <Value>(value: Value | null | undefined) => Value
	readonly isPacket: (value: unknown) => value is Record<string, unknown>
	readonly fileEntry: (value: unknown) => FileEntry
	readonly fileEntries: (value: unknown) => Record<string, FileEntry>

	readonly syncfsQueue: Map<string, SyncQueue>
	opfsSyncWorkerUrl?: string
	readonly getWorker: () => OpfsWorker
	readonly callWorker: (
		type: string,
		payload: object,
		callback: TransportResult,
	) => void
	readonly queuePersist: (mount: Mount) => void
	readonly mount: (mount: Mount) => MemNode
	syncFsIgnore:
		| ((
				type: SyncDestination,
				operation: 'create' | 'remove',
				path: string,
		  ) => boolean)
		| null
	syncFsOnProgress:
		| ((progress: number, type: SyncDestination, path: string | null) => void)
		| null
	readonly syncfs: (
		mount: Mount,
		populate: boolean,
		callback: Completion,
	) => void
	readonly getLocalSet: (mount: Mount, callback: SnapshotResult) => void
	readonly getRemoteSet: (mount: Mount, callback: SnapshotResult) => void
	readonly loadLocalEntry: (path: string, callback: EntryResult) => void
	readonly storeLocalEntry: (
		path: string,
		entry: FileEntry,
		callback: Completion,
	) => void
	readonly removeLocalEntry: (path: string, callback: Completion) => void
	readonly loadRemoteEntry: (
		mount: Mount,
		path: string,
		callback: EntryResult,
	) => void
	readonly storeRemoteEntry: (
		mount: Mount,
		path: string,
		entry: FileEntry,
		callback: Completion,
	) => void
	readonly removeRemoteEntry: (
		mount: Mount,
		path: string,
		callback: Completion,
	) => void
	readonly changeSet: (
		source: Snapshot,
		destination: Snapshot,
	) => { create: string[]; remove: string[] }
	readonly createEntry: (
		mount: Mount,
		source: Snapshot,
		destination: SyncDestination,
		path: string,
	) => Promise<void>
	readonly removeEntry: (
		mount: Mount,
		destination: SyncDestination,
		path: string,
	) => Promise<void>
	readonly runReconciliation: (
		mount: Mount,
		source: Snapshot,
		destination: Snapshot,
		changes: { create: string[]; remove: string[] },
	) => Promise<void>
	readonly reconcile: (
		mount: Mount,
		source: Snapshot,
		destination: Snapshot,
		callback: Completion,
	) => void
	readonly quit: () => void
	readonly opfsDirectoryCache: Map<string, Set<string>>
	readonly opfsRead: (
		root: string,
		path: string,
		offset: number,
		length: number,
	) => Promise<unknown>
	readonly opfsWrite: (
		root: string,
		path: string,
		offset: number,
		contents: Uint8Array<ArrayBufferLike>,
		fileSize?: number,
	) => Promise<unknown>
	readonly opfsList: (root: string) => Promise<Record<string, FileEntry>>
	readonly opfsUnlink: (
		root: string,
		path: string | readonly string[],
	) => Promise<unknown>
	readonly opfsFlush: (root: string) => Promise<unknown>
	readonly initOPFS: (
		mode: TransferMode | undefined,
		root: string | undefined,
	) => void
}

declare global {
	const WASMFS: boolean
	const OPFS: NativeOpfs
	const PATH: { join2(root: string, path: string): string }
	const MEMFS: {
		mount(mount: Mount): MemNode
		getFileDataAsTypedArray(node: MemNode): Uint8Array<ArrayBufferLike>
	}
	const FS: {
		readdir(path: string): string[]
		isDir(mode: number): boolean
		isFile(mode: number): boolean
		stat(path: string): { mode: number; mtime: Date }
		lookupPath(path: string): { node: MemNode }
		mkdirTree(path: string, mode: number): void
		writeFile(
			path: string,
			contents: Uint8Array<ArrayBufferLike>,
			flags: { canOwn: boolean },
		): void
		chmod(path: string, mode: number): void
		utime(path: string, accessed: Date, changed: Date): void
		rmdir(path: string): void
		unlink(path: string): void
	}
	const Module: {
		isLazyAsset?(path: string): boolean
		installLazyAsset(path: string, entry: FileEntry): void
	}
	const LibraryManager: { library: Record<string, unknown> }
	function mergeInto(
		library: Record<string, unknown>,
		declarations: object,
		options?: object | null,
	): void
	function addAtExit(code: string): void
	function _wasmfs_create_opfs_backend(): number
	const BufferedBlobReader: new (blob: Blob) => object
	function unzipRaw(blobReader: object): Promise<{ entries: ZipEntry[] }>
}
