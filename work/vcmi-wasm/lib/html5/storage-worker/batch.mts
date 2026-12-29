import {
	folderAt,
	isDirectoryMode,
	openFile,
	readFromHandle,
	recordWrite,
	writeToHandle,
} from './files.mts'

import type { BatchRead, BatchReadResult, BatchWrite } from './batch.types.mts'
import type {
	ReadSlice,
	StorageLocation,
	StoredRead,
	WriteSlice,
} from './files.types.mts'

function handleKey(location: StorageLocation): string {
	return location.root + location.path
}

class BatchHandles {
	private cached: FileSystemSyncAccessHandle | undefined
	private pathname: string | undefined

	match(location: StorageLocation): FileSystemSyncAccessHandle | undefined {
		return this.pathname === handleKey(location) ? this.cached : undefined
	}

	update(handle: FileSystemSyncAccessHandle, location: StorageLocation): void {
		if (handle !== this.cached) {
			this.cached?.close()
		}

		this.cached = handle
		this.pathname = handleKey(location)
	}

	close(): void {
		this.cached?.close()
		this.cached = undefined
		this.pathname = undefined
	}
}

export async function writeSlice(
	request: WriteSlice,
	handles?: BatchHandles,
): Promise<number> {
	const { root, path: pathname, mode } = request
	if (isDirectoryMode(mode)) {
		recordWrite(request, 0, true)
		await folderAt(root, pathname, true)

		return 0
	}

	const cached = handles?.match(request)
	if (cached) {
		return writeToHandle(cached, request)
	}

	const handle = await openFile(request, true)
	const written = writeToHandle(handle, request)
	if (handles) {
		handles.update(handle, request)
	} else {
		handle.close()
	}

	return written
}

export async function readSlice(
	request: ReadSlice,
	handles?: BatchHandles,
): Promise<StoredRead> {
	const cached = handles?.match(request)
	if (cached) {
		return readFromHandle(cached, request)
	}

	const handle = await openFile(request, false)
	const result = readFromHandle(handle, request)
	if (handles) {
		handles.update(handle, request)
	} else {
		handle.close()
	}

	return result
}

export async function writeBatch(
	request: BatchWrite,
): Promise<{ written: number }> {
	const { root, parts, mode, timestamp } = request
	const handles = new BatchHandles()
	let written = 0

	parts.sort()
	try {
		for (const part of parts) {
			written += await writeSlice({ ...part, root, mode, timestamp }, handles)
		}
	} finally {
		handles.close()
	}

	return { written }
}

function joinParts(
	parts: readonly Uint8Array<ArrayBuffer>[],
	length: number,
): Uint8Array<ArrayBuffer> {
	const [whole] = parts
	if (parts.length === 1 && whole) {
		return whole
	}

	const output = new Uint8Array(length)
	let offset = 0
	for (const part of parts) {
		output.set(part, offset)
		offset += part.length
	}

	return output
}

export async function readBatch(request: BatchRead): Promise<BatchReadResult> {
	const { root, groups } = request
	const handles = new BatchHandles()
	const contents: Uint8Array<ArrayBuffer>[] = []

	try {
		for (const group of groups) {
			let totalLength = 0
			const parts: Uint8Array<ArrayBuffer>[] = []
			for (const slice of group) {
				const part = await readSlice({ ...slice, root }, handles)
				parts.push(part.contents)
				totalLength += part.contents.length
			}

			contents.push(joinParts(parts, totalLength))
		}
	} finally {
		handles.close()
	}

	return { contents }
}
