import { isDocument } from './contracts.mts'

import type { BatchRead, BatchWrite } from './batch.types.mts'
import type { MountedFileRequest } from './directory.types.mts'
import type { ReadSlice, StorageLocation, WriteSlice } from './files.types.mts'
import type { StorageWire } from './wire.types.mts'

export function document(value: unknown): Record<string, unknown> {
	if (!isDocument(value)) {
		throw new Error('Invalid OPFS worker payload')
	}

	return value
}

function text(value: unknown): string {
	if (typeof value !== 'string') {
		throw new Error('Expected an OPFS path or request type')
	}

	return value
}

function numeric(value: unknown): number {
	if (typeof value !== 'number') {
		throw new Error('Expected an OPFS size, offset or mode')
	}

	return value
}

function optionalNumber(value: unknown): number | undefined {
	return typeof value === 'number' ? value : undefined
}

function timestamp(value: unknown): Date {
	if (!(value instanceof Date)) {
		throw new Error('Expected an OPFS timestamp')
	}

	return value
}

function contents(value: unknown): Uint8Array<ArrayBufferLike> | null {
	if (value === undefined || value === null) {
		return null
	}

	if (value instanceof Int8Array) {
		return new Uint8Array(value.buffer, value.byteOffset, value.byteLength)
	}

	if (!(value instanceof Uint8Array)) {
		throw new Error('Expected bytes to write to OPFS')
	}

	return value
}

function array(value: unknown): unknown[] {
	if (!Array.isArray(value)) {
		throw new Error('Expected an OPFS batch')
	}

	return value
}

export function readWire(value: unknown): StorageWire {
	const request = isDocument(value) ? value : {}
	const command = request['type']
	const type = typeof command === 'string' ? command : undefined
	const requestId = optionalNumber(request['requestId'])
	const payload = request['payload'] ?? {}

	return { type, requestId, payload }
}

export function requestRoot(payload: Record<string, unknown>): string {
	return text(payload['root'])
}

export function requestLocation(
	payload: Record<string, unknown>,
): StorageLocation {
	const root = requestRoot(payload)
	const path = text(payload['path'])

	return { root, path }
}

function readPart(raw: unknown): Omit<ReadSlice, 'root'> {
	const part = document(raw)
	const path = text(part['path'])
	const offset = optionalNumber(part['offset']) ?? 0
	const length = optionalNumber(part['length'])

	return { path, offset, length }
}

function writePart(
	raw: unknown,
): Omit<WriteSlice, 'root' | 'timestamp' | 'mode'> {
	const part = document(raw)
	const path = text(part['path'])
	const offset = optionalNumber(part['offset']) ?? 0
	const bytes = contents(part['contents'])
	const fileSize = optionalNumber(part['fileSize'])

	return { path, offset, contents: bytes, fileSize }
}

export function requestRead(payload: Record<string, unknown>): ReadSlice {
	const root = requestRoot(payload)

	return { root, ...readPart(payload) }
}

export function requestWrite(payload: Record<string, unknown>): WriteSlice {
	const root = requestRoot(payload)
	const date = timestamp(payload['timestamp'])
	const mode = numeric(payload['mode'])
	const part = writePart(payload)

	return { root, timestamp: date, mode, ...part }
}

function readGroup(raw: unknown): Omit<ReadSlice, 'root'>[] {
	return array(raw).map(readPart)
}

export function requestBatchRead(payload: Record<string, unknown>): BatchRead {
	const root = requestRoot(payload)
	const groups = array(payload['groups']).map(readGroup)

	return { root, groups }
}

export function requestBatchWrite(
	payload: Record<string, unknown>,
): BatchWrite {
	const root = requestRoot(payload)
	const parts = array(payload['parts']).map(writePart)
	const date = timestamp(payload['timestamp'])
	const mode = numeric(payload['mode'])

	return { root, parts, timestamp: date, mode }
}

export function pathsToDelete(payload: Record<string, unknown>): string[] {
	const raw = payload['path']
	const values = Array.isArray(raw) ? raw : [raw]

	return values.map(text)
}

function mountedFile(raw: unknown): MountedFileRequest {
	const query = document(raw)
	const path = text(query['path'])
	const lazy = Boolean(query['lazy'])

	return { path, lazy }
}

export function requestMountedFiles(
	payload: Record<string, unknown>,
): MountedFileRequest[] {
	return array(payload['files']).map(mountedFile)
}
