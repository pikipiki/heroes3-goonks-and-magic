import type { ReactNode } from 'react'
import type { ServiceKey, RecoverySave } from '../services.types'

export interface SaveRecoveryPanelProps {
  readonly saves: readonly RecoverySave[]
  readonly onResume?: ((key: ServiceKey) => void) | undefined
  readonly onExport?: ((key: ServiceKey) => void) | undefined
  readonly onDelete?: ((key: ServiceKey) => void) | undefined
  readonly onImport?: (file: File) => void
  readonly busy?: boolean
  readonly error?: ReactNode
}

export interface SaveCardsProps extends Pick<
  SaveRecoveryPanelProps,
  'saves' | 'busy' | 'onResume' | 'onExport' | 'onDelete'
> {
  readonly onDeleteSelected: (save: RecoverySave) => void
}
