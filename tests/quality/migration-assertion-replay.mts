import { appendFileSync } from 'node:fs'

import { aroundEach, expect } from 'vitest'

function recordMigrationAssertions(destination: string): void {
  aroundEach(async (runTest, context) => {
    expect.setState({ assertionCalls: 0 })
    await runTest()

    const globalCount = expect.getState().assertionCalls
    const localCount = context.expect.getState().assertionCalls
    const { task } = context
    const record = {
      path: task.file.filepath,
      name: task.fullTestName,
      count: globalCount + localCount,
    }

    appendFileSync(destination, JSON.stringify(record) + '\n')
  })
}

const DESTINATION = process.env['GOONK_MIGRATION_ASSERTIONS']
if (DESTINATION) {
  recordMigrationAssertions(DESTINATION)
}
