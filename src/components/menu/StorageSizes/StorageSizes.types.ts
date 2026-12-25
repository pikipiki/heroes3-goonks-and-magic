export interface StorageSize {
  readonly name: string
  readonly size: string
}

export interface StorageSizesProps {
  readonly sizes: readonly StorageSize[]
}
