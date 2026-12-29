import { openSyncAccessHandle } from './access-handle.mts'
import { isDocument, storagePathParts } from './contracts.mts'

import type {
	DiskMetadata,
	RootDirectory,
	StorageMetadata,
} from './metadata.types.mts'

const OPFS_TIMESTAMPS_FILE = '.emscripten-opfs-stats'
const TEXT_DECODER = new TextDecoder()
const TEXT_ENCODER = new TextEncoder()
const ROOT_DIRECTORIES = new Map<string, RootDirectory>()

function decodeMetadata(bytes: Uint8Array<ArrayBuffer>): DiskMetadata {
	const raw: unknown = JSON.parse(TEXT_DECODER.decode(bytes))
	if (!isDocument(raw) || !isDocument(raw['nodes'])) {
		return { nodes: {} }
	}

	const nodes = raw['nodes']

	return { ...raw, nodes }
}

async function restoreMetadata(
	directory: FileSystemDirectoryHandle,
): Promise<DiskMetadata> {
	let access: FileSystemSyncAccessHandle | undefined
	try {
		const file = await directory.getFileHandle(OPFS_TIMESTAMPS_FILE, {
			create: false,
		})
		access = await openSyncAccessHandle(file)
		const size = access.getSize()
		if (size > 0) {
			const buffer = new Uint8Array(size)
			access.read(buffer, { at: 0 })

			return decodeMetadata(buffer)
		}
	} catch {
		return { nodes: {} }
	} finally {
		access?.close()
	}

	return { nodes: {} }
}

async function openRoot(root: string): Promise<FileSystemDirectoryHandle> {
	let folder = await navigator.storage.getDirectory()
	for (const part of storagePathParts(root)) {
		folder = await folder.getDirectoryHandle(part, { create: true })
	}

	return folder
}

export async function getRootDirectory(
	root: string,
	reload = false,
): Promise<RootDirectory> {
	const mount = root || ''
	const cached = ROOT_DIRECTORIES.get(mount)
	if (cached && !reload) {
		return cached
	}

	const dir = cached ? cached.dir : await openRoot(mount)
	const meta = await restoreMetadata(dir)
	const record = { dir, meta }
	ROOT_DIRECTORIES.set(mount, record)

	return record
}

function existingRoot(root: string): RootDirectory {
	const cached = ROOT_DIRECTORIES.get(root)
	if (!cached) {
		throw new Error('root "' + root + '" directory not found')
	}

	return cached
}

function storageKey(pathname: string): string {
	return pathname.startsWith('/') ? pathname.substring(1) : pathname
}

export function updateMetadata(
	root: string,
	pathname: string,
	metadata: StorageMetadata,
): void {
	const { meta } = existingRoot(root)
	const entryKey = storageKey(pathname)
	const { timestamp, mode, isDir, length } = metadata
	meta.nodes[entryKey] = {
		t: timestamp.getTime(),
		m: mode,
		d: isDir,
		l: length,
	}
}

export function readMetadata(
	root: string,
	pathname: string,
): StorageMetadata | null {
	const { meta } = existingRoot(root)
	const entryKey = storageKey(pathname)
	const stored = meta.nodes[entryKey]
	if (!isDocument(stored)) {
		return null
	}

	const time = stored['t']
	const mode = stored['m']
	const isDir = stored['d']
	const size = stored['l']
	const length = typeof size === 'number' ? size : 0
	const knownTime = typeof time === 'number' && typeof mode === 'number'
	const knownKind = typeof isDir === 'boolean'
	if (!knownTime || !knownKind) {
		return null
	}

	const timestamp = new Date(time)

	return { timestamp, mode, isDir, length }
}

export function removeMetadata(root: string, pathname: string): void {
	const { meta } = existingRoot(root)
	const entryKey = storageKey(pathname)
	delete meta.nodes[entryKey]
}

export async function flushMetadata(root: string): Promise<void> {
	const { dir: directory, meta } = existingRoot(root)
	if (Object.keys(meta.nodes).length === 0) {
		try {
			await directory.removeEntry(OPFS_TIMESTAMPS_FILE)
		} catch {
			return
		}

		return
	}

	const file = await directory.getFileHandle(OPFS_TIMESTAMPS_FILE, {
		create: true,
	})
	const access = await openSyncAccessHandle(file)
	access.truncate(0)
	access.write(TEXT_ENCODER.encode(JSON.stringify(meta)))
	access.flush()
	access.close()
}
