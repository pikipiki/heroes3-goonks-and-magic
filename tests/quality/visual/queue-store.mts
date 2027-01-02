import {
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { join } from 'node:path'

import { storedQueue } from './queue-schema.mts'
import type { JobQueue, QueueJob } from './queue-store.types.mts'
export type { JobQueue, QueueJob } from './queue-store.types.mts'

export const terminal = new Set(['passed', 'failed', 'skipped'])

export function queuePath(runDir: string): string {
  return join(runDir, 'queue.json')
}

export function writeQueue(runDir: string, queue: JobQueue): void {
  mkdirSync(runDir, { recursive: true })
  const path = queuePath(runDir)
  const temporary = `${path}.${process.pid}.tmp`
  queue.updatedAt = new Date().toISOString()
  writeFileSync(temporary, JSON.stringify(queue, null, 2) + '\n')
  renameSync(temporary, path)
}

export function readQueue(runDir: string): JobQueue {
  return storedQueue(JSON.parse(readFileSync(queuePath(runDir), 'utf8')))
}

function processAlive(pid: number): boolean {
  try {
    process.kill(pid, 0)

    return true
  } catch (error) {
    if (typeof error !== 'object' || error === null) {
      return false
    }

    return 'code' in error && error.code === 'EPERM'
  }
}

export function lockRun(runDir: string): () => void {
  const lock = join(runDir, 'run.lock')
  if (existsSync(lock)) {
    const pid = Number(readFileSync(lock, 'utf8'))
    if (pid && pid !== process.pid && processAlive(pid)) {
      throw new Error(
        `Une autre exécution (pid ${pid}) traite déjà ${runDir}. Attendez sa fin ou arrêtez-la.`,
      )
    }
  }

  writeFileSync(lock, String(process.pid))

  return () => rmSync(lock, { force: true })
}

export function recoverInterrupted(queue: JobQueue): number {
  let recovered = 0
  for (const job of queue.jobs) {
    if (job.status === 'running') {
      job.status = 'pending'
      job.history.push({
        status: 'interrupted',
        endedAt: new Date().toISOString(),
      })
      recovered += 1
    }
  }

  return recovered
}

export function nextJob<Job extends QueueJob>(
  queue: JobQueue<Job>,
): Job | null {
  const byId = new Map(queue.jobs.map((job) => [job.id, job]))
  for (const job of queue.jobs) {
    if (job.status !== 'pending') continue

    const needs = (job.needs ?? []).map((needId) => byId.get(needId))
    if (needs.some((need) => need && !terminal.has(need.status))) continue

    const blocked = needs.find((need) => need && need.status !== 'passed')
    if (blocked) {
      job.status = 'skipped'
      job.history.push({
        status: 'skipped',
        reason: `dépend de ${blocked.id} (${blocked.status})`,
        endedAt: new Date().toISOString(),
      })
      continue
    }

    return job
  }

  return null
}

export function requeue<Job extends QueueJob>(
  queue: JobQueue<Job>,
  predicate: (job: Job) => boolean,
): number {
  const selected = new Set(
    queue.jobs.filter((job) => predicate(job)).map((job) => job.id),
  )
  let grew = true
  while (grew) {
    grew = false
    for (const job of queue.jobs) {
      if (
        !selected.has(job.id) &&
        job.status === 'skipped' &&
        (job.needs ?? []).some((needId) => selected.has(needId))
      ) {
        selected.add(job.id)
        grew = true
      }
    }
  }

  for (const job of queue.jobs) {
    if (selected.has(job.id)) {
      job.status = 'pending'
      job.attempts = 0
    }
  }

  return selected.size
}
