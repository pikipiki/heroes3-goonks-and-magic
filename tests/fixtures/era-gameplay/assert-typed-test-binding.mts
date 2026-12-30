import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { z } from 'zod'

const ERA_SUITE = /^tests\/era-[a-z0-9-]+\.test\.mjs$/u
const SHA256 = /^[a-f0-9]{64}$/u
const RECORD = z.object({
  sourceSha256: z.string().regex(SHA256),
  targetSha256: z.string().regex(SHA256),
})
const BINDINGS = z.record(z.string().regex(ERA_SUITE), RECORD)
const receipt = new URL('./type-only-test-revalidation.json', import.meta.url)
const document: unknown = JSON.parse(readFileSync(receipt, 'utf8'))
const bindings = BINDINGS.parse(document)
const GUARDED = RECORD.extend({
  previousTypedSha256: z.string().regex(SHA256).optional(),
  tests: z.number().int().positive(),
  assertions: z.record(z.string().min(1), z.number().int().positive()),
})
const GUARDED_BINDINGS = z.record(z.string().regex(ERA_SUITE), GUARDED)
const guardedReceipt = new URL(
  './guarded-test-revalidation.json',
  import.meta.url,
)
const guardedDocument: unknown = JSON.parse(
  readFileSync(guardedReceipt, 'utf8'),
)
const guarded = GUARDED_BINDINGS.parse(guardedDocument)
const inventory = new URL(
  '../../../docs/typescript-migration/inventory-current.json',
  import.meta.url,
)

function verifyGuardedReplays(): void {
  const snapshot: unknown = JSON.parse(readFileSync(inventory, 'utf8'))
  const entries = z.record(z.string(), z.unknown()).parse(snapshot)

  for (const [file, proof] of Object.entries(guarded)) {
    const previous = proof.previousTypedSha256
    const replayKey = previous === undefined ? 'guardedReplay' : 'fixtureReplay'
    if (previous === undefined) {
      assert.equal(bindings[file], undefined, file)
    } else {
      assert.deepEqual(
        bindings[file],
        {
          sourceSha256: proof.sourceSha256,
          targetSha256: previous,
        },
        file,
      )
    }

    const target = file.replace(/\.mjs$/u, '.mts')
    const trace = Object.entries(proof.assertions).sort()
    assert(trace.length > 0, file)
    const digest = createHash('sha256')
      .update(JSON.stringify(trace))
      .digest('hex')
    const entry = z.object({
      role: z.literal('active_test'),
      javascriptPredecessor: z.literal(file),
      [replayKey]: z.object({
        originalSha256: z.literal(proof.sourceSha256),
        candidateSha256: z.literal(proof.targetSha256),
        tests: z.literal(proof.tests),
        assertionTraceSha256: z.literal(digest),
      }),
    })
    entry.parse(entries[target])
  }
}

verifyGuardedReplays()

export function typedTestReferenceHash(
  root: string,
  file: string,
): string | undefined {
  const binding = guarded[file] ?? bindings[file]
  if (!binding) {
    return undefined
  }

  const target = file.replace(/\.mjs$/u, '.mts')
  const bytes = readFileSync(join(root, target))
  const fingerprint = createHash('sha256').update(bytes).digest('hex')
  assert.equal(fingerprint, binding.targetSha256, target)

  return binding.sourceSha256
}

export function assertTypedTestBinding(file: string, hash: string): boolean {
  const historical = typedTestReferenceHash(process.cwd(), file)
  if (historical === undefined) {
    return false
  }

  assert.equal(hash, historical, file)

  return true
}
