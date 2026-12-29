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

export function typedTestReferenceHash(
  root: string,
  file: string,
): string | undefined {
  const binding = bindings[file]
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
