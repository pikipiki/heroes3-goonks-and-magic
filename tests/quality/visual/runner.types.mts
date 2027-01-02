import type { JobQueue, QueueJob } from './queue-store.types.mts'

export interface FailureDetails {
  signal?: NodeJS.Signals | null
  missing?: readonly string[] | undefined
}

export interface RunnerOptions {
  maxAttempts?: number
  onEvent?: (message: string) => void
}

export interface ProcessSettings {
  cwd: string | undefined
  env: NodeJS.ProcessEnv
  logFile: string
  timeoutMs: number | undefined
}

export interface ProcessResult {
  code: number | null
  signal: NodeJS.Signals | null
}

export interface ImageComparison {
  image: string
  status: string
  changedPixels?: number
}

export interface JobOutcome extends ProcessResult {
  ok: boolean
  missing?: string[]
  results?: ImageComparison[] | undefined
}

export interface RunAttempt {
  attempt: number
  startedAt: string
  endedAt: string
  seconds: number
  exit: number | null
  signal: NodeJS.Signals | null
  status?: 'passed' | 'failed'
  classification?: string
  missing?: string[] | undefined
}

interface ScheduledJob extends QueueJob {
  results?: ImageComparison[] | undefined
}

export interface CaptureJob extends ScheduledJob {
  kind: 'capture'
  suite: string
  screens: string[]
  format: string
  width: number
  language: string
  engine: string
  source: 'reference' | 'candidate'
  images: string[]
}

export interface CommandJob extends ScheduledJob {
  kind: 'command'
  command: [string, ...string[]]
  cwd?: string
  env?: Record<string, string>
  timeoutMs?: number
  comparison?: string
}

interface RunContext {
  root: string
  referenceDir?: string
  baselineDir: string
  matrixRunner: string
  jobTimeoutMs?: number
}

export interface RunnerQueue extends JobQueue<CaptureJob | CommandJob> {
  context: RunContext
}

export interface ActiveRun extends RunContext {
  runDir: string
}
