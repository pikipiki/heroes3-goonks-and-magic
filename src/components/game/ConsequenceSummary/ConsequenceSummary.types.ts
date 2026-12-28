import type { MouseEventHandler, ReactNode } from 'react'
import type {
  ServiceCost,
  ServiceAssetProps,
  ConsequenceEntry,
} from '../services.types'

export interface ConsequenceSummaryProps extends ServiceAssetProps {
  readonly items: readonly ConsequenceEntry[]
  readonly cost?: ServiceCost
  readonly recovered?: ServiceCost
  readonly warning?: ReactNode
  readonly acknowledged?: boolean
  readonly onAcknowledge?: (value: boolean) => void
  readonly onConfirm?: MouseEventHandler<HTMLButtonElement> | undefined
  readonly disabled?: boolean
}
