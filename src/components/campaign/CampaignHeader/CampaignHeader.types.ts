import type { ReactNode } from 'react'

export interface CampaignHeaderProps {
  readonly eyebrow: string
  readonly title: ReactNode
  readonly closeLabel: string
  readonly onClose?: (() => void) | undefined
}
