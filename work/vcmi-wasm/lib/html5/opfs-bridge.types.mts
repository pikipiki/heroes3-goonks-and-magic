import type { StorageMetadata } from './storage-worker/metadata.types.mts'

export interface OpfsWorker extends Worker {
	requestId: number
}

export interface OpfsReadResult {
	readonly contents: Uint8Array<ArrayBuffer>
	readonly read: number
	readonly timestamp: Date
	readonly mode: number
}

export interface OpfsReadPart {
	readonly path: string
	readonly offset?: number
	readonly length?: number
}

export type OpfsWriteBytes = Uint8Array<ArrayBuffer> | Int8Array<ArrayBuffer>

export interface OpfsWritePart {
	readonly path: string
	readonly offset: number
	readonly contents?: OpfsWriteBytes
	readonly fileSize?: number
}

export type StorageEntries = Record<string, StorageMetadata>
export type ResultReader<Result> = (result: unknown) => Result

declare global {
	var opfsWorker: OpfsWorker | undefined
}
