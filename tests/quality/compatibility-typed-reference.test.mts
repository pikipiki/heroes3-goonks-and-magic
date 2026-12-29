import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, test } from 'vitest'

import { inventoryErm } from '../../scripts/era-bridge/compatibility/erm-inventory.mjs'
import { buildCompatibilityInventory } from '../../scripts/era-bridge/compatibility/inventory.mjs'

const PROJECT_ROOT = fileURLToPath(new URL('../..', import.meta.url))
const PROGRAM = '!?FU(Example);\n!!VRv1:S1;'
const PROGRAM_PATH = 'Data/s/probe.erm'
const MIGRATED_REFERENCE = 'tests/era-advanced-artifacts.test.mjs'
const UNKNOWN_REFERENCE = 'tests/era-nonexistent-coverage-reference.test.mjs'

test('accepts a source-bound typed test reference and refuses an unknown path', () => {
  const root = mkdtempSync(join(tmpdir(), 'compatibility-reference-'))
  const scriptDir = join(root, 'Data/s')

  try {
    mkdirSync(scriptDir, { recursive: true })
    writeFileSync(join(root, PROGRAM_PATH), PROGRAM)

    const inventory = inventoryErm(PROGRAM, PROGRAM_PATH)
    const [event] = inventory.events

    assert.ok(event)

    const reviewed = {
      id: 'example',
      file: PROGRAM_PATH,
      line: 1,
      codeSha256: event.source.codeSha256,
      status: 'partial',
      scope: 'Test source-bound references',
      implementation: [MIGRATED_REFERENCE],
      evidence: [MIGRATED_REFERENCE],
    }

    const build: (evidence: string) => unknown = (evidence) =>
      buildCompatibilityInventory({
        projectRoot: PROJECT_ROOT,
        sourceRoot: root,
        bindings: { events: [{ ...reviewed, evidence: [evidence] }] },
      })

    expect(() => build(MIGRATED_REFERENCE)).toThrow(
      expect.objectContaining({ path: join(root, 'Data/AmeCre.pac') }),
    )
    expect(() => build(UNKNOWN_REFERENCE)).toThrow(
      expect.objectContaining({ path: join(PROJECT_ROOT, UNKNOWN_REFERENCE) }),
    )
  } finally {
    rmSync(root, { force: true, recursive: true })
  }
})
