import type { TroopActionChoiceCopyProps } from '../../components/hero/TroopActionChoiceCopy/TroopActionChoiceCopy.types'
import type { TroopDismissConfirmationProps } from '../../components/hero/TroopDismissConfirmation/TroopDismissConfirmation.types'

export interface TroopChoice extends TroopActionChoiceCopyProps {
  readonly disabled: boolean
}

export interface TroopActionsDisplay {
  readonly title: string
  readonly unitLabel: string
  readonly armyName: string
  readonly confirmation: TroopDismissConfirmationProps | null
  readonly leaveChoice: TroopChoice
  readonly dismissChoice: TroopChoice
  readonly lastStackNote: string | null
  readonly leaveNote: string | null
  readonly statusMessage: string
  readonly confirmLabel: string
  readonly confirmDisabled: boolean
  readonly backLabel: string
  readonly pending: boolean
}
