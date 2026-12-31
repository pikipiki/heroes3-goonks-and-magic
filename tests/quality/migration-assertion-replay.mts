import { appendFileSync } from 'node:fs'

import { aroundEach, expect } from 'vitest'

const storyExpect =
  typeof document === 'undefined'
    ? undefined
    : (await import('storybook/test')).expect

function recordMigrationAssertions(destination: string): void {
  aroundEach(async (runTest, context) => {
    expect.setState({ assertionCalls: 0 })
    storyExpect?.setState({ assertionCalls: 0 })
    await runTest()

    const counters = new Set([
      expect.getState(),
      context.expect.getState(),
      storyExpect?.getState(),
    ])
    let count = 0
    for (const state of counters) {
      count += state?.assertionCalls ?? 0
    }

    const { task } = context
    const record = {
      path: task.file.filepath,
      name: task.fullTestName,
      count,
    }

    appendFileSync(destination, JSON.stringify(record) + '\n')
  })
}

const DESTINATION = process.env['GOONK_MIGRATION_ASSERTIONS']
if (DESTINATION) {
  recordMigrationAssertions(DESTINATION)
}
