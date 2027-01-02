export const FROZEN_ROLES: ReadonlySet<string> = new Set([
  'historical_evidence',
  'generated_reproducible',
  'third_party',
])
export const MIGRATION_ROLES: ReadonlySet<string> = new Set([
  'active_source',
  'active_tool',
  'active_test',
  'design_prototype',
])

const STATIC_SERVER = 'work/browser-tests/static-server.mjs'
const ACTIVE_SERVER_SHA256 =
  '95d7166364d1affe70ac00196e4b050b551ceb9079ac231872a625997c8ffdea'

export function activeStaticServer(
  path: string,
  initial: string,
  current: string,
  digest: () => string,
): boolean {
  if (path !== STATIC_SERVER || initial !== 'historical_evidence') {
    return false
  }

  return current === 'active_tool' && digest() === ACTIVE_SERVER_SHA256
}

export function predecessor(destination: string): string {
  if (destination.endsWith('.cts')) {
    return destination.replace(/\.cts$/u, '.cjs')
  }

  if (destination.endsWith('.tsx')) {
    return destination.replace(/\.tsx$/u, '.jsx')
  }

  return destination.replace(/\.mts$/u, '.mjs')
}

export function acceptsReplay(role: string, original: string): boolean {
  const supportedTool =
    original.startsWith('scripts/') ||
    original === 'tools/migration-harness/import-guard-ast.mjs' ||
    original === 'tools/migration-harness/import-guard-cli.mjs' ||
    original === 'tools/migration-harness/import-guard-paths.mjs' ||
    original ===
      'tools/migration-harness/child-coverage-merge/eslint-config-alias.mjs' ||
    original === 'tests/quality/restrict-identifier.mjs' ||
    original === 'tests/quality/compare-storybook.mjs' ||
    original === 'tests/quality/storybook-pixels.mjs' ||
    original === 'tests/quality/vitest.storybook.config.mjs' ||
    original === 'tests/quality/browser-signals.mjs' ||
    original === 'tests/quality/check-dom-css.mjs' ||
    original === 'tests/quality/check-format.mjs' ||
    original === 'tests/quality/script-concealment.mjs' ||
    original === 'tests/quality/concealment-review.mjs' ||
    original === 'tests/quality/no-fixed-test-wait.mjs' ||
    original === 'tests/quality/no-hidden-react-ui.mjs' ||
    original === 'tests/quality/no-hidden-native-markup.mjs' ||
    original === 'tests/quality/dom-concealment.mjs' ||
    original === 'tests/quality/baseline.mjs' ||
    original === 'tests/quality/visual/planner.mjs' ||
    original === 'tests/quality/visual/inspect.mjs' ||
    original === 'tests/quality/visual/queue-store.mjs' ||
    original === 'tests/quality/visual/dependency-map.mjs' ||
    original === 'tests/quality/visual/ci-impact.mjs' ||
    original === 'tests/quality/visual/workspace.mjs' ||
    original === 'tests/quality/visual/runner.mjs' ||
    original === 'tests/quality/visual/report.mjs' ||
    original === 'tests/quality/visual/pixel-tolerance.mjs' ||
    original === 'tests/quality/visual/css-impact.mjs' ||
    original === 'tests/quality/visual/matrix-report.mjs' ||
    original === 'tests/quality/visual/tooling-graph.mjs' ||
    original === 'tests/quality/visual/stability.mjs' ||
    original === 'work/browser-tests/retry-browser-crash.mjs' ||
    original === 'work/browser-tests/stable-capture.mjs' ||
    original === STATIC_SERVER
  const testedTool = role === 'active_tool' && supportedTool
  const campaignPublisher =
    role === 'active_source' &&
    original === 'scripts/publish-campaign-media.mjs'
  const eraCommand =
    role === 'active_source' && original === 'scripts/era-bridge/cli.mjs'
  const testOrTool = role === 'active_test' || testedTool

  return testOrTool || eraCommand || campaignPublisher
}

export const REPLAYED_VISUAL_TOOLS: ReadonlySet<string> = new Set([
  'tests/quality/visual/css-impact.mts',
  'tests/quality/visual/matrix-report.mts',
  'tests/quality/visual/pixel-tolerance.mts',
  'tests/quality/visual/tooling-graph.mts',
])

export const REPLAYED_TOOLS: ReadonlySet<string> = new Set([
  ...REPLAYED_VISUAL_TOOLS,
  'tools/migration-harness/import-guard-paths.mts',
  'tests/quality/army-panel-fixtures.mts',
  'tests/quality/battle-player-fixtures.mts',
  'tests/quality/check-dom-css.mts',
  'tests/quality/check-format.mts',
  'tests/quality/creature-presentation-fixtures.mts',
  'tests/quality/dialog-presentation-fixtures.mts',
  'tests/quality/exchange-player-fixtures.mts',
  'tests/quality/g2-coverage-fixture.mts',
  'tests/quality/hero-equipment-variant-fixtures.mts',
  'tests/quality/hero-exchange-fixtures.mts',
  'tests/quality/hero-exchange-player-fixtures.mts',
  'tests/quality/hosted-turn-notifications-fixtures.mts',
  'tests/quality/mobile-battle-surface-fixtures.mts',
  'tests/quality/mobile-fixtures.mts',
  'tests/quality/mobile-user-fixtures.mts',
  'tests/quality/qualification-fixtures.mts',
  'tests/quality/storybook-pixels.mts',
  'tests/quality/town-menu-player-fixtures.mts',
  'tests/quality/vitest.storybook.config.mts',
  'work/browser-tests/artifact-transfer-fixture.mts',
  'work/browser-tests/retry-browser-crash.mts',
  'work/browser-tests/static-server.mts',
  'work/browser-tests/stable-capture.mts',
])
