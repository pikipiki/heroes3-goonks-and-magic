import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'

import { z } from 'zod'
import { sameErasedModule } from './check-erased-module.mts'

const ERA_TEST = /^tests\/era-[a-z0-9-]+\.test\.mjs$/u
const HEX_DIGEST = /^[a-f0-9]{64}$/u
const RECEIPT = 'tests/fixtures/era-gameplay/type-only-test-revalidation.json'
const BINDINGS = z.record(
  z.string().regex(ERA_TEST),
  z.object({
    sourceSha256: z.string().regex(HEX_DIGEST),
    targetSha256: z.string().regex(HEX_DIGEST),
  }),
)

function fingerprint(source: Buffer): string {
  return createHash('sha256').update(source).digest('hex')
}

export function recordEraTestBindings(
  moved: ReadonlyMap<string, string>,
): void {
  const eraTests = [...moved].filter(([source]) => ERA_TEST.test(source))
  if (!eraTests.length) {
    return
  }

  const serialized: unknown = JSON.parse(readFileSync(RECEIPT, 'utf8'))
  const bindings = BINDINGS.parse(serialized)
  for (const [source, target] of eraTests) {
    assert.equal(target, source.replace(/\.mjs$/u, '.mts'))
    const original = execFileSync('git', ['show', `HEAD:${source}`])
    const typed = readFileSync(target)
    assert.ok(sameErasedModule(original.toString(), typed.toString()), source)

    const receipt = {
      sourceSha256: fingerprint(original),
      targetSha256: fingerprint(typed),
    }
    if (bindings[source]) {
      assert.deepEqual(bindings[source], receipt, source)
    }

    bindings[source] = receipt
  }

  const entries = Object.entries(bindings)
  const ordered = Object.fromEntries(entries.sort())
  writeFileSync(RECEIPT, JSON.stringify(ordered, null, 2) + '\n')
}
