import { z } from 'zod'

import type { JobQueue } from './queue-store.types.mts'
import type { RunAttempt, RunnerQueue } from './runner.types.mts'

const CAPTURE = z.object({
  kind: z.literal('capture'),
  suite: z.string(),
  screens: z.array(z.string()),
  format: z.string(),
  width: z.number(),
  language: z.string(),
  engine: z.string(),
  source: z.enum(['reference', 'candidate']),
  images: z.array(z.string()),
})
const COMMAND = z.object({
  kind: z.literal('command'),
  command: z.tuple([z.string()], z.string()),
  cwd: z.string().optional(),
  env: z.record(z.string(), z.string()).optional(),
  timeoutMs: z.number().optional(),
  comparison: z.string().optional(),
})
const CONTEXT = z.object({
  root: z.string(),
  baselineDir: z.string(),
  referenceDir: z.string().optional(),
  matrixRunner: z.string(),
  jobTimeoutMs: z.number().optional(),
})
const RUNNER = z.object({
  context: CONTEXT,
  jobs: z.array(z.discriminatedUnion('kind', [CAPTURE, COMMAND])),
})
const COMPARISON = z.union([
  z.object({
    file: z.string(),
    image: z.string().optional(),
    changedPixels: z.number(),
  }),
  z.object({
    file: z.null().optional(),
    image: z.string(),
    changedPixels: z.number(),
  }),
])
const REPORT = z.object({ results: z.array(COMPARISON).optional() })

function hasRunDetails(queue: JobQueue): queue is RunnerQueue {
  return RUNNER.safeParse(queue).success
}

export function runnerQueue(queue: JobQueue): RunnerQueue {
  if (!hasRunDetails(queue)) {
    throw new Error('Invalid visual run')
  }

  return queue
}

export function comparisonReport(value: unknown): z.infer<typeof REPORT> {
  return REPORT.parse(value)
}

function hasStatus(
  entry: RunAttempt,
): entry is RunAttempt & { status: string } {
  return entry.status !== undefined
}

export function completedAttempt(
  entry: RunAttempt,
): RunAttempt & { status: string } {
  if (!hasStatus(entry)) {
    throw new Error('Missing attempt status')
  }

  return entry
}

export function failureStack(error: unknown): unknown {
  const isObject = typeof error === 'object' && error !== null
  if (isObject && 'stack' in error) {
    return error.stack
  }

  return undefined
}
