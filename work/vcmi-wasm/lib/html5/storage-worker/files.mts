import { openSyncAccessHandle } from './access-handle.mts'
import { storagePathParts } from './contracts.mts'
import { getRootDirectory, readMetadata, updateMetadata } from './metadata.mts'

import type {
	ReadSlice,
	StorageDirectoryEntry,
	StorageLocation,
	StoredFile,
	StoredRead,
	WriteSlice,
} from './files.types.mts'
import type { StorageMetadata } from './metadata.types.mts'

const FILE_TYPE_BITS = 0o170000
const DIRECTORY_TYPE = 0o040000

export async function folderAt(
	root: string,
	pathname: string | readonly string[],
	create: boolean,
): Promise<FileSystemDirectoryHandle> {
	const { dir: rootFolder } = await getRootDirectory(root)
	const segments =
		typeof pathname === 'string' ? storagePathParts(pathname) : pathname
	let folder = rootFolder
	for (const component of segments) {
		folder = await folder.getDirectoryHandle(component, { create })
	}

	return folder
}

export async function parentFolder(
	location: StorageLocation,
	create: boolean,
): Promise<StorageDirectoryEntry> {
	const { root, path: pathname } = location
	const parts = storagePathParts(pathname)
	const name = parts.pop()
	const dir = await folderAt(root, parts, create)

	return { dir, name: name ?? '' }
}

export async function openFile(
	location: StorageLocation,
	create: boolean,
): Promise<FileSystemSyncAccessHandle> {
	const { dir: directory, name } = await parentFolder(location, create)
	const handle = await directory.getFileHandle(name, { create })

	return openSyncAccessHandle(handle)
}

export function readFromHandle(
	handle: FileSystemSyncAccessHandle,
	request: ReadSlice,
): StoredRead {
	const { offset } = request
	const size = handle.getSize()
	let length = request.length || size
	if (offset + length > size) {
		length = size - offset
	}

	const contents = new Uint8Array(Math.max(0, length))
	const read = handle.read(contents, { at: offset })

	return { contents, read }
}

export function writeToHandle(
	handle: FileSystemSyncAccessHandle,
	request: WriteSlice,
): number {
	const { offset, contents, fileSize } = request
	if (offset > handle.getSize()) {
		handle.truncate(offset)
	}

	const written = handle.write(contents ?? new Uint8Array(0), { at: offset })
	if (typeof fileSize === 'number' && handle.getSize() > fileSize) {
		handle.truncate(fileSize)
	}

	recordWrite(request, handle.getSize(), false)

	return written
}

export function recordWrite(
	request: WriteSlice,
	size: number,
	isDir: boolean,
): void {
	const { root, path: pathname, timestamp, mode } = request
	updateMetadata(root, pathname, { timestamp, mode, isDir, length: size })
}

export function isDirectoryMode(mode: number): boolean {
	return (mode & FILE_TYPE_BITS) === DIRECTORY_TYPE
}

export function metadataAt(location: StorageLocation): StorageMetadata {
	const metadata = readMetadata(location.root, location.path)
	if (!metadata) {
		throw new Error('OPFS file metadata is missing: ' + location.path)
	}

	return metadata
}

export async function readAsFile(
	location: StorageLocation,
): Promise<StoredFile> {
	const { dir: directory, name } = await parentFolder(location, false)
	const handle = await directory.getFileHandle(name)
	const blob = await handle.getFile()
	const { timestamp, mode } = metadataAt(location)

	return { timestamp, mode, blob }
}
