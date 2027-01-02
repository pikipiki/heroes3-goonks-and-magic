import { copyFileSync, mkdirSync, symlinkSync } from 'node:fs'
import { dirname, join } from 'node:path'

const QUALITY = 'tests/quality'
const NODE_MODULES = 'node_modules'
const REQUIRED_VALUE = 'src/browser/required-value.mts'

export const MIGRATION_FIXTURE_SOURCES = [
  'migration-renames.mts',
  'migration-storage-captures.mts',
  'migration-replay-scope.mts',
  'migration-narrowing-guards.mts',
  'migration-native-probe.mts',
  'migration-http-response.mts',
  'migration-guard-layouts.mts',
  'migration-game-fixtures.mts',
  'migration-wog-fixtures.mts',
  'migration-worker-fixtures.mts',
  'migration-named-orders.mts',
  'migration-scenarios.mts',
  'migration-guard-aliases.mts',
  'migration-guard-imports.mts',
  'migration-file-reader.mts',
  'migration-json-reader.mts',
  'migration-guard-fixed-key.mts',
  'migration-required-guard.mts',
  'migration-browser-guards.mts',
  'migration-phone-bounds.mts',
  'migration-shell-entries.mts',
  'migration-guard-blocks.mts',
  'migration-guard-return.mts',
  'migration-reload-guard.mts',
  'check-erased-module.mts',
  'executable-module-tree.mts',
  'rewrite-migration-imports.mts',
  'migration-concealment.mts',
  'migration-eslint-rules.mts',
  'migration-import-scanner.mts',
  'migration-journey-layout.mts',
  'migration-test-sections.mts',
  'migration-visual-planning.mts',
  'migration-visual-verdict.mts',
  'player-journey-titles.mts',
]

export const LINT_FIXTURE_SOURCES = [
  'git-quality.mjs',
  ...MIGRATION_FIXTURE_SOURCES,
  'eslint.config.mjs',
  'typed-function-length.mts',
  'dom-visibility.mjs',
  'dom-visibility.d.mts',
  'jsx-a11y-props.mts',
  'require-image-alt.mts',
  'no-click-only-static-control.mts',
  'icon-button-name.mts',
  'no-hidden-native-markup.mts',
  'no-hidden-native-markup.types.mts',
  'no-hidden-native-template.mts',
  'no-hidden-native-ui.mts',
  'no-hidden-native-ui.types.mts',
  'no-hidden-react-ui.mts',
  'no-hidden-react-ui.types.mts',
  'estree-jsx.d.mts',
  'no-fixed-test-wait.mts',
  'no-set-timeout.mts',
  'no-use-effect.mts',
  'test-interaction-policy.mjs',
  'restrict-identifier.mts',
  'restrict-identifier.types.mts',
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

export function copyRequiredValueForFixture(
  checkout: string,
  fixtureRoot: string,
  needsGuard = true,
): void {
  if (!needsGuard) {
    return
  }

  const destination = join(fixtureRoot, REQUIRED_VALUE)

  mkdirSync(dirname(destination), { recursive: true })
  copyFileSync(join(checkout, REQUIRED_VALUE), destination)
}

export function copyEngineOrders(checkout: string, fixtureRoot: string): void {
  const relative = 'src/browser/engine/order-codes.mts'
  const destination = join(fixtureRoot, relative)

  mkdirSync(dirname(destination), { recursive: true })
  copyFileSync(join(checkout, relative), destination)
}
