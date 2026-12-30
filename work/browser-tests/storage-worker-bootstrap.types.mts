export type StorageWorkerMessage = [
  message: unknown,
  options?: Transferable[] | StructuredSerializeOptions,
]

export interface StorageWorkerCollector {
  readonly ready: Promise<unknown>
}

export interface StorageWorkerBootstrapReply {
  readonly storageSourceReady?: boolean
}

declare global {
  var startTracedStorageWorker: () => Promise<void>
}
