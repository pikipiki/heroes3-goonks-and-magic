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

const ARTIFACT_VALIDATORS = 'tests/fixtures/era-gameplay/artifact-bindings.mts'
const ARTIFACT_DIGEST =
  'aadafe42f30c2dbaf889d287748fcc135c0b80a22e96a1f6cce47fecb0a6b0da'
const ARTIFACT_IMPORTS = new Map([
  [
    'tests/era-orb-chaos238.test.mts',
    {
      original: '../scripts/era-bridge/artifacts/orb-chaos238.mjs',
      fingerprint:
        '1beef5b362a5dde3dcb7cbb2a57f5e6c5f4447340e105ba57f9ed5c4b03ea8e4',
    },
  ],
  [
    'tests/era-hydra-queen259.test.mts',
    {
      original: '../scripts/era-bridge/artifacts/hydra-queen259.mjs',
      fingerprint:
        'c2c6ddbdffc1b5e72378f3e0c97bcb39589baec6f3fedf356cfd92bdd02f9639',
    },
  ],
  [
    'tests/era-wayfarer260.test.mts',
    {
      original: '../scripts/era-bridge/artifacts/wayfarer260.mjs',
      fingerprint:
        '0d4311130dcbc1b21ae90a0b366bdf78d1246e1823227a08adec0bc5d8594baa',
    },
  ],
])

const POLICY_VALIDATORS = 'tests/fixtures/era-gameplay/artifact-policies.mts'
const POLICY_DIGEST =
  'f92b7f21af3d9300436b8a33c635d23bee589d86b86c06e7455dfd51a23a758e'
const POLICY_IMPORTS = new Map([
  [
    'tests/era-advanced-artifacts.test.mts',
    {
      original: '../scripts/era-bridge/artifacts/advanced-runtime.mjs',
      fingerprint:
        '7ec910c9af3bbe5cadfb3c5d802190bd45ea8df5beef3c60d49fbb8c660b69a0',
    },
  ],
  [
    'tests/era-interference-artifacts.test.mts',
    {
      original: '../scripts/era-bridge/artifacts/interference-runtime.mjs',
      fingerprint:
        'b98072f4ecd7da2eb22eafb0609b62a60219aa54e011765d304aab6b4c622d7a',
    },
  ],
  [
    'tests/era-stateful-artifacts.test.mts',
    {
      original: '../scripts/era-bridge/artifacts/stateful-runtime.mjs',
      fingerprint:
        'fd5aaf7f8703f1fff3cd3bb3a76d1cb2a998f46c7b3f1368aca6431751ddb9fe',
    },
  ],
])

function referenceBytes(root: string, target: string): Buffer {
  const bytes = readFileSync(join(root, target))
  const policy = POLICY_IMPORTS.get(target)
  const transition = policy ?? ARTIFACT_IMPORTS.get(target)

  if (transition === undefined) {
    return bytes
  }

  const fingerprint = createHash('sha256').update(bytes).digest('hex')
  assert.equal(fingerprint, transition.fingerprint, target)

  const modulePath = policy ? POLICY_VALIDATORS : ARTIFACT_VALIDATORS
  const expected = policy ? POLICY_DIGEST : ARTIFACT_DIGEST
  const validators = readFileSync(join(root, modulePath))
  const dependency = createHash('sha256').update(validators).digest('hex')

  assert.equal(dependency, expected, modulePath)

  const previous = bytes
    .toString()
    .replace(modulePath.replace(/^tests\//u, './'), transition.original)

  return Buffer.from(previous)
}

export function typedTestReferenceHash(
  root: string,
  file: string,
): string | undefined {
  const binding = guarded[file] ?? bindings[file]
  if (!binding) {
    return undefined
  }

  const target = file.replace(/\.mjs$/u, '.mts')
  const bytes = referenceBytes(root, target)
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
