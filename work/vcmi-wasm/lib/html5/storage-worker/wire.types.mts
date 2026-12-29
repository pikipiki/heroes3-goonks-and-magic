export interface StorageWire {
	readonly type: string | undefined
	readonly requestId: number | undefined
	readonly payload: unknown
}
