export interface QueueJob {
  id: string
  status: string
  history: { status: string; endedAt?: string; reason?: string }[]
  needs?: string[]
  attempts?: number
}

export interface JobQueue<Job extends QueueJob = QueueJob> {
  jobs: Job[]
  updatedAt?: string
}

export const terminal: Set<string>
export function queuePath(runDir: string): string
export function writeQueue(runDir: string, queue: JobQueue): void
export function readQueue(runDir: string): JobQueue
export function lockRun(runDir: string): () => void
export function recoverInterrupted(queue: JobQueue): number
export function nextJob<Job extends QueueJob>(queue: JobQueue<Job>): Job | null
export function requeue<Job extends QueueJob>(
  queue: JobQueue<Job>,
  predicate: (job: Job) => boolean,
): number
