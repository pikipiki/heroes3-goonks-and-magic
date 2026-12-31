import {
	readDeleteReply,
	readEntryListing,
	readFlushReply,
	readOpfsParts,
	readOpfsResult,
	readWrittenCount,
} from './opfs-bridge-results.mts'
import {
	asErrorMessage,
	asErrorName,
	isDocument,
} from './storage-worker/contracts.mts'

import type {
	OpfsReadPart,
	OpfsReadResult,
	OpfsWorker,
	OpfsWriteBytes,
	OpfsWritePart,
	ResultReader,
	StorageEntries,
} from './opfs-bridge.types.mts'

declare const GOONK_OPFS_BROWSER_WORKER_TEXT: string

const FILE_PERMISSIONS = 0o100666
const WORKER_MIME = 'text/javascript'

function getOpfsWorker(): OpfsWorker {
	if (globalThis.opfsWorker) {
		return globalThis.opfsWorker
	}

	const opfsSyncWorkerSource = GOONK_OPFS_BROWSER_WORKER_TEXT
	const script = new Blob([opfsSyncWorkerSource], {
		type: WORKER_MIME,
	})
	const workerUrl = URL.createObjectURL(script)
	const worker = Object.assign(new Worker(workerUrl), { requestId: 0 })
	globalThis.opfsWorker = worker

	return worker
}

function callWorker<Result>(
	type: string,
	payload: object,
	read: ResultReader<Result>,
	transfer: Transferable[] = [],
): Promise<Result> {
	const worker = getOpfsWorker()
	const requestId = worker.requestId++

	return new Promise((resolve, reject) => {
		function receive(event: MessageEvent<unknown>): void {
			const reply = event.data
			if (!isDocument(reply) || reply['requestId'] !== requestId) {
				return
			}

			worker.removeEventListener('message', receive)
			if (!reply['ok']) {
				const failure = reply['error']
				const error = new Error(asErrorMessage(failure))
				error.name = asErrorName(failure)
				reject(error)

				return
			}

			try {
				resolve(read(reply['result']))
			} catch (error) {
				reject(error)
			}
		}

		worker.addEventListener('message', receive)
		worker.postMessage({ type, payload, requestId }, transfer)
	})
}

export function opfsRead(
	root: string,
	path: string,
	offset?: number,
	length?: number,
): Promise<OpfsReadResult> {
	return callWorker('read', { root, path, offset, length }, readOpfsResult)
}

export function opfsWrite(
	root: string,
	path: string,
	offset: number,
	contents: OpfsWriteBytes,
	fileSize?: number,
): Promise<number> {
	const timestamp = new Date()
	const payload = {
		root,
		path,
		offset,
		contents,
		fileSize,
		timestamp,
		mode: FILE_PERMISSIONS,
	}

	return callWorker('write', payload, readWrittenCount, [contents.buffer])
}

function writeBuffers(part: OpfsWritePart): ArrayBuffer[] {
	return part.contents ? [part.contents.buffer] : []
}

export function opfsWriteParts(
	root: string,
	parts: readonly OpfsWritePart[],
): Promise<number> {
	const timestamp = new Date()
	const payload = { root, parts, timestamp, mode: FILE_PERMISSIONS }
	const transfer = parts.flatMap(writeBuffers)

	return callWorker('pwrite', payload, readWrittenCount, transfer)
}

export function opfsReadParts(
	root: string,
	groups: readonly (readonly OpfsReadPart[])[],
): Promise<Uint8Array<ArrayBuffer>[]> {
	return callWorker('pread', { root, groups }, readOpfsParts)
}

export function opfsList(root: string): Promise<StorageEntries> {
	return callWorker('list', { root }, readEntryListing)
}

export function opfsUnlink(
	root: string,
	path: string | readonly string[],
): Promise<{ deleted: boolean }> {
	return callWorker('unlink', { root, path }, readDeleteReply)
}

export function opfsFlush(root: string): Promise<{ flushed: boolean }> {
	return callWorker('flush', { root }, readFlushReply)
}
