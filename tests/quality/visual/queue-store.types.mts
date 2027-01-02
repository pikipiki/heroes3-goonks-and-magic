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
