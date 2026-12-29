import { asErrorName, storagePathParts } from './contracts.mts'
import { parentFolder } from './files.mts'
import {
	flushMetadata,
	getRootDirectory,
	readMetadata,
	removeMetadata,
	updateMetadata,
} from './metadata.mts'

import type {
	DirectoryScan,
	MountedFile,
	MountedFileRequest,
} from './directory.types.mts'
import type { StorageMetadata } from './metadata.types.mts'

declare const GOONK_OPFS_BROWSER_VARIANT: boolean

const DIRECTORY_PERMISSIONS = 0o040755
const FILE_TYPE_BITS = 0o170000
const FILE_TYPE = 0o100000
const MOUNT_HANDLES = new Map<string, Map<string, FileSystemFileHandle>>()

function fillParentDirectories(
	scan: DirectoryScan,
	pathname: string,
	timestamp: Date,
): void {
	const segments = storagePathParts(pathname)
	for (let depth = 1; depth < segments.length; depth++) {
		const parent = segments.slice(0, depth).join('/')
		if (!scan.meta.nodes[parent]) {
			updateMetadata(scan.root, parent, {
				timestamp,
				mode: DIRECTORY_PERMISSIONS,
				isDir: true,
				length: 0,
			})
			scan.changed = true
		}
	}
}

async function restoreFileMetadata(
	scan: DirectoryScan,
	pathname: string,
	handle: FileSystemFileHandle,
	metadata: StorageMetadata,
): Promise<void> {
	let size = metadata.length
	try {
		const file = await handle.getFile()
		size = file.size
	} catch (error) {
		console.warn(
			'Failed to read OPFS file size during metadata recovery for "' +
				pathname +
				'"',
			error,
		)
	}

	metadata.isDir = false
	metadata.mode = (metadata.mode & ~FILE_TYPE_BITS) | FILE_TYPE
	metadata.length = size
	updateMetadata(scan.root, pathname, metadata)
	scan.changed = true
}

function isDirectoryHandle(
	handle: FileSystemHandle,
): handle is FileSystemDirectoryHandle {
	return handle.kind === 'directory'
}

function isFileHandle(
	handle: FileSystemHandle,
): handle is FileSystemFileHandle {
	return handle.kind === 'file'
}

async function listDirectory(
	scan: DirectoryScan,
	directory: FileSystemDirectoryHandle,
	prefix: string,
): Promise<void> {
	for await (const [name, handle] of directory.entries()) {
		const pathname = prefix ? prefix + '/' + name : name
		if (isDirectoryHandle(handle)) {
			await listDirectory(scan, handle, pathname)
			continue
		}

		if (!isFileHandle(handle)) {
			continue
		}

		const metadata = readMetadata(scan.root, pathname)
		if (!metadata) {
			continue
		}

		if (metadata.isDir) {
			await restoreFileMetadata(scan, pathname, handle, metadata)
		}

		fillParentDirectories(scan, pathname, metadata.timestamp)
		scan.entries[scan.root + '/' + pathname] = metadata
		scan.handles?.set('/' + pathname, handle)
	}
}

export async function listFiles(
	root: string,
	retainHandles: boolean,
): Promise<Record<string, StorageMetadata>> {
	const { dir: directory, meta } = await getRootDirectory(root, true)
	let handles: Map<string, FileSystemFileHandle> | null = null
	if (GOONK_OPFS_BROWSER_VARIANT && retainHandles) {
		handles = new Map()
	}
	const entries: Record<string, StorageMetadata> = {}
	const scan = { root, meta, entries, handles, changed: false }

	await listDirectory(scan, directory, '')
	for (const pathname of Object.keys(meta.nodes)) {
		const metadata = readMetadata(root, pathname)
		const entryKey = root + '/' + pathname
		if (metadata?.isDir && !entries[entryKey]) {
			entries[entryKey] = { ...metadata, length: 0 }
		}
	}

	if (scan.changed) {
		await flushMetadata(root)
	}

	if (GOONK_OPFS_BROWSER_VARIANT && handles) {
		MOUNT_HANDLES.set(root, handles)
	}

	return entries
}

export function releaseMount(root: string): void {
	MOUNT_HANDLES.delete(root)
}

export async function mountedFiles(
	root: string,
	files: readonly MountedFileRequest[],
): Promise<(MountedFile | null)[]> {
	const handles = MOUNT_HANDLES.get(root)

	async function mountedFile(
		request: MountedFileRequest,
	): Promise<MountedFile | null> {
		const { path: pathname, lazy } = request
		const handle = handles?.get(pathname)
		const metadata = readMetadata(root, pathname)
		if (!handle || !metadata) {
			return null
		}

		try {
			const blob = await handle.getFile()
			if (lazy) {
				return { ...metadata, blob }
			}

			const contents = new Uint8Array(await blob.arrayBuffer())

			return { ...metadata, contents }
		} catch {
			return null
		}
	}

	return Promise.all(files.map(mountedFile))
}

export async function deleteFiles(
	root: string,
	paths: readonly string[],
): Promise<{ deleted: boolean }> {
	let deleted = true
	for (const pathname of paths) {
		removeMetadata(root, pathname)
		const location = { root, path: pathname }
		if (GOONK_OPFS_BROWSER_VARIANT) {
			const { dir: directory, name } = await parentFolder(location, false)
			await directory.removeEntry(name)
		} else {
			try {
				const { dir: directory, name } = await parentFolder(location, false)
				await directory.removeEntry(name, { recursive: true })
			} catch (error) {
				if (asErrorName(error) !== 'NotFoundError') {
					deleted = false
				}
			}
		}
	}

	return { deleted }
}
