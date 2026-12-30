import { mkdirSync, symlinkSync } from 'node:fs'
import { join } from 'node:path'

const QUALITY = 'tests/quality'
const NODE_MODULES = 'node_modules'

export const LINT_FIXTURE_SOURCES = [
  'git-quality.mjs',
  'migration-renames.mts',
  'migration-narrowing-guards.mts',
  'migration-guard-aliases.mts',
  'migration-required-guard.mts',
  'migration-guard-blocks.mts',
  'check-erased-module.mts',
  'executable-module-tree.mts',
  'rewrite-migration-imports.mts',
  'eslint.config.mjs',
  'dom-visibility.mjs',
  'dom-visibility.d.mts',
  'jsx-a11y-props.mts',
  'require-image-alt.mts',
  'no-click-only-static-control.mts',
  'icon-button-name.mts',
  'no-hidden-native-markup.mjs',
  'no-hidden-native-markup.d.mts',
  'no-hidden-native-template.mjs',
  'no-hidden-native-ui.mjs',
  'no-hidden-native-template.d.mts',
  'no-hidden-native-ui.d.mts',
  'no-hidden-react-ui.mjs',
  'no-fixed-test-wait.mjs',
  'no-set-timeout.mts',
  'no-use-effect.mts',
  'test-interaction-policy.mjs',
  'restrict-identifier.mjs',
  'restrict-identifier.d.mts',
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
