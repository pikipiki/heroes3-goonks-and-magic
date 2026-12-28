import type { MouseEventHandler, ReactNode } from 'react'

export interface StorageUsageProps {
  readonly used: number
  readonly total: number
  readonly downloadProgress?: number | null
  readonly busy?: boolean
  readonly offlineReady?: boolean
  readonly onDownload?: MouseEventHandler<HTMLButtonElement> | undefined
  readonly onRepair?: MouseEventHandler<HTMLButtonElement> | undefined
  readonly error?: ReactNode
}
