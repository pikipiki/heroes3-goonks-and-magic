import type { SessionRecoveryServices } from '../../../browser/recovery-dialog.types.mjs'

export type SessionRecoveryContainerProps = Pick<
  SessionRecoveryServices,
  'dismiss' | 'state'
>
