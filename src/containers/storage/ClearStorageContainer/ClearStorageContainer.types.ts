import type { StorageServices } from '../../../browser/storage-cleanup.mjs'

export type ClearStorageContainerProps = Pick<
  StorageServices,
  'actions' | 'state'
>
