import { readBatch, readSlice, writeBatch, writeSlice } from './batch.mts'
import { asErrorMessage, asErrorName } from './contracts.mts'
import {
	deleteFiles,
	listFiles,
	mountedFiles,
	releaseMount,
} from './directory.mts'
import { metadataAt, readAsFile } from './files.mts'
import { flushMetadata, readMetadata } from './metadata.mts'
import {
	document,
	pathsToDelete,
	readWire,
	requestBatchRead,
	requestBatchWrite,
	requestLocation,
	requestMountedFiles,
	requestRead,
	requestRoot,
	requestWrite,
} from './wire.mts'

import type { MountedFile } from './directory.types.mts'
import type { StorageWire } from './wire.types.mts'

declare const self: DedicatedWorkerGlobalScope
declare const GOONK_OPFS_BROWSER_VARIANT: boolean

function reply(
	request: StorageWire,
	result: unknown,
	transfer: Transferable[] = [],
): void {
	const { type, requestId } = request
	self.postMessage({ type, requestId, ok: true, result }, transfer)
}

function replyError(request: StorageWire, failure: unknown): void {
	const { type, requestId } = request
	const name = asErrorName(failure)
	const message = asErrorMessage(failure)
	self.postMessage({ type, requestId, ok: false, error: { name, message } })
}

function mountedTransfer(entry: MountedFile | null): ArrayBuffer[] {
	if (!entry || !('contents' in entry)) {
		return []
	}

	return [entry.contents.buffer]
}

async function replyWithRead(
	request: StorageWire,
	payload: Record<string, unknown>,
): Promise<void> {
	const location = requestRead(payload)
	const stored = readMetadata(location.root, location.path)
	const result = await readSlice(location)
	const { timestamp, mode } = stored ?? metadataAt(location)
	reply(request, { ...result, timestamp, mode }, [result.contents.buffer])
}

async function replyWithReadBatch(
	request: StorageWire,
	payload: Record<string, unknown>,
): Promise<void> {
	const result = await readBatch(requestBatchRead(payload))
	const transfers = result.contents.map((contents) => contents.buffer)
	reply(request, result, transfers)
}

async function replyWithMountedFiles(
	request: StorageWire,
	payload: Record<string, unknown>,
): Promise<void> {
	const entries = await mountedFiles(
		requestRoot(payload),
		requestMountedFiles(payload),
	)
	const transfers = entries.flatMap(mountedTransfer)
	reply(request, entries, transfers)
}

async function runOperation(request: StorageWire): Promise<void> {
	const { type } = request
	const payload = document(request.payload)
	switch (type) {
		case 'pwrite':
			if (Array.isArray(payload['parts']) && payload['parts'].length === 0) {
				reply(request, { written: 0 })
				return
			}

			reply(request, await writeBatch(requestBatchWrite(payload)))
			return
		case 'write': {
			const written = await writeSlice(requestWrite(payload))
			reply(request, { written })
			return
		}
		case 'pread':
			await replyWithReadBatch(request, payload)
			return
		case 'file':
			reply(request, await readAsFile(requestLocation(payload)))
			return
		case 'read':
			await replyWithRead(request, payload)
			return
		case 'unlink': {
			const paths = pathsToDelete(payload)
			reply(request, await deleteFiles(requestRoot(payload), paths))
			return
		}
		case 'mount-files':
			if (GOONK_OPFS_BROWSER_VARIANT) {
				await replyWithMountedFiles(request, payload)
				return
			}

			throw new Error('unknown OPFS worker message type: ' + type)
		case 'release-mount':
			if (GOONK_OPFS_BROWSER_VARIANT) {
				releaseMount(requestRoot(payload))
				reply(request, {})
				return
			}

			throw new Error('unknown OPFS worker message type: ' + type)
		case 'list': {
			const keepHandles =
				GOONK_OPFS_BROWSER_VARIANT && Boolean(payload['retainFileHandles'])
			reply(request, await listFiles(requestRoot(payload), keepHandles))
			return
		}
		case 'flush':
			await flushMetadata(requestRoot(payload))
			reply(request, { flushed: true })
			return
		default:
			throw new Error('unknown OPFS worker message type: ' + type)
	}
}

async function processRequest(raw: unknown): Promise<void> {
	const request = readWire(raw)
	try {
		await runOperation(request)
	} catch (error) {
		replyError(request, error)
	}
}

function onStorageMessage(event: MessageEvent<unknown>): void {
	void processRequest(event.data).catch(console.error)
}

self.onmessage = onStorageMessage
