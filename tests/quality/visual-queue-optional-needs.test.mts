import { expect, test } from 'vitest'
import { nextJob, requeue } from './visual/queue-store.mts'

test('selects a pending job whose dependency list is omitted', () => {
  const independent = { id: 'independent', status: 'pending', history: [] }

  expect(nextJob({ jobs: [independent] })).toBe(independent)
  expect(independent.status).toBe('pending')
  expect(independent.history).toEqual([])
})

test('requeue leaves a skipped job with no dependency list untouched', () => {
  const retry = { id: 'retry', status: 'failed', attempts: 2, history: [] }
  const unrelated = {
    id: 'independent',
    status: 'skipped',
    attempts: 1,
    history: [],
  }
  const dependent = {
    id: 'dependent',
    status: 'skipped',
    needs: ['retry'],
    attempts: 1,
    history: [],
  }
  const queue = { jobs: [unrelated, dependent, retry] }

  expect(requeue(queue, (job: { id: string }) => job.id === 'retry')).toBe(2)
  expect(retry).toMatchObject({ status: 'pending', attempts: 0 })
  expect(dependent).toMatchObject({ status: 'pending', attempts: 0 })
  expect(unrelated).toMatchObject({ status: 'skipped', attempts: 1 })
})
