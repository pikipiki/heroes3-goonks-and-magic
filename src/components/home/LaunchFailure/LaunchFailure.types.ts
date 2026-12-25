export interface LaunchFailureProps {
  readonly title: string
  readonly message: string
  readonly restartLabel: string
  readonly restarting: boolean
  readonly onRestart: () => void
}
