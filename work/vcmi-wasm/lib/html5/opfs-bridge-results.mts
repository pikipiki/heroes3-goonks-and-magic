import { isDocument } from './storage-worker/contracts.mts'

import type { OpfsReadResult, StorageEntries } from './opfs-bridge.types.mts'
import type { StorageMetadata } from './storage-worker/metadata.types.mts'

function invalidReply(): never {
	throw new Error('Invalid OPFS worker result')
}

export function readOpfsResult(result: unknown): OpfsReadResult {
	if (!isDocument(result)) {
		return invalidReply()
	}

	const { contents, read, timestamp, mode } = result
	const isPayload =
		contents instanceof Uint8Array && contents.buffer instanceof ArrayBuffer
	const hasSize = typeof read === 'number' && typeof mode === 'number'
	const hasRead = isPayload && hasSize
	if (!hasRead || !(timestamp instanceof Date)) {
		return invalidReply()
	}

	const bytes = new Uint8Array(
		contents.buffer,
		contents.byteOffset,
		contents.byteLength,
	)

	return { contents: bytes, read, timestamp, mode }
}

function isByteBuffer(value: unknown): value is Uint8Array<ArrayBuffer> {
	const hasTypedArray = value instanceof Uint8Array

	return hasTypedArray && value.buffer instanceof ArrayBuffer
}

export function readOpfsParts(result: unknown): Uint8Array<ArrayBuffer>[] {
	if (!isDocument(result)) {
		return invalidReply()
	}

	const contents: unknown = result['contents']
	if (!Array.isArray(contents) || !contents.every(isByteBuffer)) {
		return invalidReply()
	}

	return contents
}

export function readWrittenCount(result: unknown): number {
	if (!isDocument(result) || typeof result['written'] !== 'number') {
		return invalidReply()
	}

	return result['written']
}

function fileMetadata(raw: unknown): StorageMetadata {
	if (!isDocument(raw)) {
		return invalidReply()
	}

	const { timestamp, mode, isDir, length } = raw
	const hasKind = typeof mode === 'number' && typeof isDir === 'boolean'
	const hasPosition = timestamp instanceof Date && typeof length === 'number'
	if (!hasKind || !hasPosition) {
		return invalidReply()
	}

	return { timestamp, mode, isDir, length }
}

export function readEntryListing(result: unknown): StorageEntries {
	if (!isDocument(result)) {
		return invalidReply()
	}

	const entries: StorageEntries = {}
	for (const [file, raw] of Object.entries(result)) {
		entries[file] = fileMetadata(raw)
	}

	return entries
}

export function readDeleteReply(result: unknown): { deleted: boolean } {
	if (!isDocument(result) || typeof result['deleted'] !== 'boolean') {
		return invalidReply()
	}

	const deleted = result['deleted']

	return { deleted }
}

export function readFlushReply(result: unknown): { flushed: boolean } {
	if (!isDocument(result) || typeof result['flushed'] !== 'boolean') {
		return invalidReply()
	}

	const flushed = result['flushed']

	return { flushed }
}
