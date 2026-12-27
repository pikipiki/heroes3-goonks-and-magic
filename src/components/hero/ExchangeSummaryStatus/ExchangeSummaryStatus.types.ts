import type { ReactNode } from 'react'

export interface ExchangeSummaryStatusProps {
  readonly titleLabel?: string | undefined
  readonly descriptionLabel?: string | undefined
  readonly route: ReactNode
  readonly statusLabel: string
}
