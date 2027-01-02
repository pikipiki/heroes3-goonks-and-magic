import {
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test, vi } from 'vitest'
import { lockRun, nextJob, requeue } from './visual/queue-store.mts'

type Job = {
  id: string
  status: string
  needs: string[]
  history: never[]
  attempts: number
}

type LockScenario = (
  directory: string,
  filename: string,
  otherProcess: number,
) => void

function job(
  jobId: string,
  status: string = 'pending',
  needs: string[] = [],
): Job {
  return { id: jobId, status, needs, history: [], attempts: 2 }
}

function withLock(run: LockScenario): void {
  const directory = mkdtempSync(join(tmpdir(), 'quality-queue-extra-'))

  try {
    const filename = join(directory, 'run.lock')
    const otherProcess = process.pid + 1

    writeFileSync(filename, String(otherProcess))
    run(directory, filename, otherProcess)
  } finally {
    vi.restoreAllMocks()
    rmSync(directory, { recursive: true, force: true })
  }
}

test('refuses another live process without replacing its lock', () => {
  withLock((directory, filename, otherProcess) => {
    const probe = vi.spyOn(process, 'kill').mockReturnValue(true)

    expect(() => lockRun(directory)).toThrow('Une autre exécution')
    expect(probe).toHaveBeenCalledExactlyOnceWith(otherProcess, 0)
    expect(readFileSync(filename, 'utf8')).toBe(String(otherProcess))
  })
})

test('refuses a process whose presence probe is permission denied', () => {
  withLock((directory, filename, otherProcess) => {
    const probe = vi.spyOn(process, 'kill').mockImplementation(() => {
      throw Object.assign(new Error('permission denied'), { code: 'EPERM' })
    })

    expect(() => lockRun(directory)).toThrow('Une autre exécution')
    expect(probe).toHaveBeenCalledExactlyOnceWith(otherProcess, 0)
    expect(readFileSync(filename, 'utf8')).toBe(String(otherProcess))
  })
})

test('reclaims a lock only when its process is absent', () => {
  withLock((directory, filename, otherProcess) => {
    const probe = vi.spyOn(process, 'kill').mockImplementation(() => {
      throw Object.assign(new Error('missing process'), { code: 'ESRCH' })
    })
    const unlock = lockRun(directory)

    try {
      expect(probe).toHaveBeenCalledExactlyOnceWith(otherProcess, 0)
      expect(readFileSync(filename, 'utf8')).toBe(String(process.pid))
    } finally {
      unlock()
    }

    expect(existsSync(filename)).toBe(false)
  })
})

test('holds jobs with running dependencies until the dependency passes', () => {
  const prerequisite = job('reference', 'running')
  const dependent = job('candidate', 'pending', ['reference'])
  const queue = { jobs: [dependent, prerequisite] }

  expect(nextJob(queue)).toBeNull()
  expect(dependent.status).toBe('pending')

  prerequisite.status = 'passed'

  expect(nextJob(queue)).toBe(dependent)
})

test('requeue propagates downstream through skipped jobs in reverse order', () => {
  const first = job('first', 'failed')
  const second = job('second', 'skipped', ['first'])
  const third = job('third', 'skipped', ['second'])
  const unrelated = job('unrelated', 'skipped')
  const queue = { jobs: [third, second, first, unrelated] }

  expect(requeue(queue, (entry: Job) => entry.id === 'first')).toBe(3)

  for (const entry of [first, second, third]) {
    expect(entry.status).toBe('pending')
    expect(entry.attempts).toBe(0)
  }

  expect(unrelated.status).toBe('skipped')
  expect(unrelated.attempts).toBe(2)
})
