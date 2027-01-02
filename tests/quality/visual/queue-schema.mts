import { readFileSync } from 'node:fs'
import { z } from 'zod'

import type { JobQueue } from './queue-store.types.mts'

const IMPACT_REPORT = z.object({
  context: z.object({ baselineDir: z.string() }),
  impact: z.object({
    screens: z.record(z.string(), z.array(z.string())),
    skipped: z.array(z.string()),
  }),
})
const HISTORY_ENTRY = z.object({
  status: z.string(),
  endedAt: z.string().optional(),
  reason: z.string().optional(),
})
const QUEUE_JOB = z.object({
  id: z.string(),
  status: z.string(),
  history: z.array(HISTORY_ENTRY),
  needs: z.array(z.string()).optional(),
  attempts: z.number().optional(),
})
const QUEUE = z.object({
  jobs: z.array(QUEUE_JOB),
  updatedAt: z.string().optional(),
})

export function readImpactReport(path: string): z.infer<typeof IMPACT_REPORT> {
  const report: unknown = JSON.parse(readFileSync(path, 'utf8'))

  return IMPACT_REPORT.parse(report)
}

function isJobQueue(value: unknown): value is JobQueue {
  return QUEUE.safeParse(value).success
}

export function storedQueue(value: unknown): JobQueue {
  if (!isJobQueue(value)) {
    throw new Error('Invalid visual queue')
  }

  return value
}
