export interface CopyCodeFieldProps {
  readonly code: string
  readonly onCopy?: (code: string) => void | Promise<void>
}
