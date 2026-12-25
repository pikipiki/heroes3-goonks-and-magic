import type { StorageServices } from '../../../browser/storage-cleanup.types.mjs'

export type ClearStorageContainerProps = Pick<
  StorageServices,
  'actions' | 'state'
>
