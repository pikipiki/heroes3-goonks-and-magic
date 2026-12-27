export interface TemporaryBootFailureProps {
  readonly message: string
  readonly retryLabel: string
  readonly onRetry: () => void
}
