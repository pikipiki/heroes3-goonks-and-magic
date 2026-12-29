import { mkdirSync, symlinkSync } from 'node:fs'
import { join } from 'node:path'

const QUALITY = 'tests/quality'
const NODE_MODULES = 'node_modules'

export const RENAME_PROOF_SOURCES = [
  'migration-renames.mts',
  'check-erased-module.mts',
  'executable-module-tree.mts',
  'rewrite-migration-imports.mts',
]

export function linkFixtureDependencies(
  checkout: string,
  fixtureRoot: string,
): void {
  mkdirSync(join(fixtureRoot, QUALITY), { recursive: true })
  for (const directory of [fixtureRoot, join(fixtureRoot, QUALITY)]) {
    const source =
      directory === fixtureRoot ? checkout : join(checkout, QUALITY)
    symlinkSync(
      join(source, NODE_MODULES),
      join(directory, NODE_MODULES),
      'dir',
    )
  }
}
