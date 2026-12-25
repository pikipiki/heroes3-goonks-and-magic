import type { SessionRecoveryServices } from '../../../browser/recovery-dialog.mjs'

export type SessionRecoveryContainerProps = Pick<
  SessionRecoveryServices,
  'dismiss' | 'state'
>
