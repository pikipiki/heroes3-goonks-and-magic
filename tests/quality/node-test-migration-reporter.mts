import { relative } from 'node:path'

import type { TestEvent } from 'node:test/reporters'

export default async function* results(
  events: AsyncIterable<TestEvent>,
): AsyncGenerator<string> {
  for await (const event of events) {
    if (event.type !== 'test:pass' && event.type !== 'test:fail') {
      continue
    }

    const { file, name, nesting, skip, todo } = event.data
    if (!file) {
      continue
    }

    const path = relative(process.cwd(), file)
    const result = event.type
    const record = JSON.stringify({ path, name, nesting, skip, todo, result })
    yield record + '\n'
  }
}
