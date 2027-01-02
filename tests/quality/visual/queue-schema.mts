import { z } from 'zod'

import type { JobQueue } from './queue-store.types.mts'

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

function isJobQueue(value: unknown): value is JobQueue {
  return QUEUE.safeParse(value).success
}

export function storedQueue(value: unknown): JobQueue {
  if (!isJobQueue(value)) {
    throw new Error('Invalid visual queue')
  }

  return value
}
