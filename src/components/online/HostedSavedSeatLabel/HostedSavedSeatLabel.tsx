import type { ReactNode } from 'react'
import type { HostedSavedSeatLabelProps } from './HostedSavedSeatLabel.types'

export function HostedSavedSeatLabel({
  gameName,
  referenceLabel,
  presenceLabel,
}: HostedSavedSeatLabelProps): ReactNode {
  return (
    <>
      <strong>{gameName}</strong>
      <small>{referenceLabel}</small>
      <span>{presenceLabel}</span>
    </>
  )
}
