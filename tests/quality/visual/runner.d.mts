import type { VisualQueue } from './report.mts'

export function classifyFailure(
  log: string,
  outcome?: {
    signal?: NodeJS.Signals | null
    missing?: readonly string[]
  },
): string

export function runQueue(
  runDir: string,
  options?: {
    maxAttempts?: number
    onEvent?: (message: string) => void
  },
): Promise<VisualQueue>
