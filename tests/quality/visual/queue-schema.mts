import { readFileSync } from 'node:fs'
import { z } from 'zod'

import type { StoredDependencyMap } from './dependency-map.types.mts'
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

const INSPECTION = QUEUE.extend({
  jobs: z.array(
    QUEUE_JOB.extend({
      suite: z.string().optional(),
      history: z.array(
        HISTORY_ENTRY.extend({
          classification: z.string().optional(),
          seconds: z.number().optional(),
        }),
      ),
      results: z
        .array(
          z.object({
            status: z.string(),
            image: z.string(),
            changedPixels: z.number().nullish(),
          }),
        )
        .nullish(),
    }),
  ),
})
const INDEXES = z.array(z.number().int().nonnegative())
const WORDS = z.array(z.string())
const CAPTURE_RECORD = z.looseObject({ files: WORDS, tokens: WORDS })
const DEPENDENCIES = z.object({
  version: z.number(),
  inventory: z.record(z.string(), WORDS),
  dictionary: z.object({ files: WORDS, tokens: WORDS }),
  screens: z.record(
    z.string(),
    z.object({ files: INDEXES, tokens: INDEXES, variants: z.number() }),
  ),
  revision: z.string().optional(),
  sha: z.string().optional(),
  fingerprint: z.string().optional(),
  createdAt: z.string().optional(),
})

export function inspectionQueue(queue: JobQueue): z.infer<typeof INSPECTION> {
  return INSPECTION.parse(queue)
}

function hasDictionary(value: unknown): value is StoredDependencyMap {
  return DEPENDENCIES.safeParse(value).success
}

export function readDependencies(path: string): StoredDependencyMap {
  const value: unknown = JSON.parse(readFileSync(path, 'utf8'))
  if (!hasDictionary(value)) {
    throw new Error('Invalid visual dependency map')
  }

  return value
}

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

export function readCaptureRecord(
  path: string,
): z.infer<typeof CAPTURE_RECORD> {
  const record: unknown = JSON.parse(readFileSync(path, 'utf8'))

  return CAPTURE_RECORD.parse(record)
}
