import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { test } from 'vitest'
import { fileURLToPath } from 'node:url'

const source = 'src/base.mjs'
const destination = 'src/base.mts'
const original = 'import { item } from "pkg"; export const result = item;'

const hash: (text: string) => string = (text: string) =>
  createHash('sha256').update(text, 'utf8').digest('hex')

const manifest = {
  tracked: [source],
  writes: [
    {
      path: destination,
      baseline: { path: source, text: original, sha256: hash(original) },
      allow: [],
    },
  ],
}

test('CLI returns bounded candidate fingerprint and fixed rejection without source leak', () => {
  const cli = fileURLToPath(
    new URL(
      '../../tools/migration-harness/import-guard-cli.mjs',
      import.meta.url,
    ),
  )

  const execute: (
    text: string,
  ) => import('child_process').SpawnSyncReturns<string> = (text: string) =>
    spawnSync(process.execPath, [cli], {
      input: JSON.stringify({
        manifest,
        candidates: [{ path: destination, text }],
      }),
      encoding: 'utf8',
    })

  const valid = execute(original)

  assert.equal(valid.status, 0)
  assert.deepEqual(JSON.parse(valid.stdout), {
    ok: true,
    files: [{ path: destination, sha256: hash(original), imports: 1 }],
  })
  assert.equal(valid.stderr, '')

  const invalid = execute(original + '\nimport "unreviewed-sensitive-marker";')

  assert.equal(invalid.status, 1)
  assert.equal(invalid.stdout, '')
  assert.equal(
    invalid.stderr,
    'candidate import/write-set guard rejected input\n',
  )
})
