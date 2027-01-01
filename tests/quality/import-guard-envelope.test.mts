import { createHash } from 'node:crypto'
import { Readable } from 'node:stream'

import { expect, test, vi } from 'vitest'

const SOURCE = 'src/base.mjs'
const TARGET = 'src/base.mts'
const PROGRAM = 'export const value = 42'
const HASH = createHash('sha256').update(PROGRAM).digest('hex')
const BASELINE = { path: SOURCE, text: PROGRAM, sha256: HASH }
const MANIFEST = {
  tracked: [SOURCE],
  writes: [{ path: TARGET, baseline: BASELINE, allow: [] }],
}
const CANDIDATES = [{ path: TARGET, text: PROGRAM }]
const LIMIT = 8 * 1024 * 1024
const FAILURE = 'candidate import/write-set guard rejected input\n'

async function runGuard(chunks: Buffer[], expected?: string): Promise<void> {
  const output = vi.fn()
  const errors = vi.fn()
  const environment = {
    ...process,
    stdin: Readable.from(chunks),
    stdout: { write: output },
    stderr: { write: errors },
    exitCode: undefined,
  }

  vi.resetModules()
  vi.stubGlobal('process', environment)

  try {
    await import('../../tools/migration-harness/import-guard-cli.mts')
  } finally {
    vi.unstubAllGlobals()
  }

  if (expected === undefined) {
    expect(environment.exitCode).toBe(1)
    expect(output).not.toHaveBeenCalled()
    expect(errors).toHaveBeenCalledExactlyOnceWith(FAILURE)

    return
  }

  expect(environment.exitCode).toBeUndefined()
  expect(errors).not.toHaveBeenCalled()
  expect(output).toHaveBeenCalledExactlyOnceWith(expected)
}

test('reads an envelope split across stream chunks and returns its verified digest', async () => {
  const text = JSON.stringify({ manifest: MANIFEST, candidates: CANDIDATES })
  const expected = JSON.stringify({
    ok: true,
    files: [{ path: TARGET, sha256: HASH, imports: 0 }],
  })

  await runGuard(
    [Buffer.from(text.slice(0, 1)), Buffer.from(text.slice(1))],
    expected + '\n',
  )
})

test.each([
  '1',
  'null',
  '{}',
  '{"other":1,"candidates":[]}',
  '{"manifest":{},"other":1}',
  '{"manifest":{},"candidates":[]}',
])('rejects invalid input %s without disclosure', async (text) => {
  await runGuard([Buffer.from(text)])
})

test('applies the total byte limit across chunks', async () => {
  await runGuard([Buffer.alloc(LIMIT), Buffer.from('x')])
})
