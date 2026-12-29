import type { ReadSlice, WriteSlice } from './files.types.mts'

export interface BatchRead {
	readonly root: string
	readonly groups: readonly (readonly Omit<ReadSlice, 'root'>[])[]
}

export interface BatchWrite {
	readonly root: string
	readonly timestamp: Date
	readonly mode: number
	readonly parts: Omit<WriteSlice, 'root' | 'timestamp' | 'mode'>[]
}

export interface BatchReadResult {
	readonly contents: Uint8Array<ArrayBuffer>[]
}
