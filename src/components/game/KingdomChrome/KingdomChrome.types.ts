import type React from 'react'

export type KingdomChromeProps = {
  resources: Readonly<Record<string, number>>
  iconURL: (name: string) => string
  labels?: Readonly<Record<string, string>>
  date?: React.ReactNode
  recruitLabel?: React.ReactNode
  onRecruits?: () => void
  modalOpen?: boolean
}
