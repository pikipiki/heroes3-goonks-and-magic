import { readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { format } from 'prettier'
import typescript from 'typescript'
import prettierConfig from '../../prettier.config.mjs'

export const browserModules = {
  'src/browser/army-transfer.mts': 'web/army-transfer.mjs',
  'src/browser/artifact-swap-return.mts': 'web/artifact-swap-return.mjs',
  'src/browser/battle-action.mts': 'web/battle-action.mjs',
  'src/browser/battle-autocombat.mts': 'web/battle-autocombat.mjs',
  'src/browser/battle-floor.mts': 'web/battle-floor.mjs',
  'src/browser/battle-guidance.mts': 'web/battle-guidance.mjs',
  'src/browser/battle-inspection.mts': 'web/battle-inspection.mjs',
  'src/browser/battle-phase.mts': 'web/battle-phase.mjs',
  'src/browser/battle-scene.mts': 'web/battle-scene.mjs',
  'src/browser/battle-selection-marks.mts': 'web/battle-selection-marks.mjs',
  'src/browser/battle-siege-gate.mts': 'web/battle-siege-gate.mjs',
  'src/browser/battle-siege.mts': 'web/battle-siege.mjs',
  'src/browser/battle-target-marks.mts': 'web/battle-target-marks.mjs',
  'src/browser/cheat-codes.mts': 'web/cheat-codes.mjs',
  'src/browser/creature-combat-traits.mts': 'web/creature-combat-traits.mjs',
  'src/browser/creature-exchange-advisor.mts':
    'web/creature-exchange-advisor.mjs',
  'src/browser/creature-exchange-report.mts':
    'web/creature-exchange-report.mjs',
  'src/browser/creature-power.mts': 'web/creature-power.mjs',
  'src/browser/creature-preview-source.mts': 'web/creature-preview-source.mjs',
  'src/browser/creature-stack-damage.mts': 'web/creature-stack-damage.mjs',
  'src/browser/creature-team-compatibility.mts':
    'web/creature-team-compatibility.mjs',
  'src/browser/faction-art.mts': 'web/faction-art.mjs',
  'src/browser/game-text.mts': 'web/game-text.mjs',
  'src/browser/henchman-sheet.mts': 'web/henchman-sheet.mjs',
  'src/browser/hero-transition.mts': 'web/hero-transition.mjs',
  'src/browser/high-score-presentation.mts': 'web/high-score-presentation.mjs',
  'src/browser/menu-launch.mts': 'web/menu-launch.mjs',
  'src/browser/mobile-layout.mts': 'web/mobile-layout.mjs',
  'src/browser/native-dialog.mts': 'web/native-dialog.mjs',
  'src/browser/runtime-manifest.mts': 'web/runtime-manifest.mjs',
  'src/browser/scenario-details.mts': 'web/scenario-details.mjs',
  'src/browser/scenario-title.mts': 'web/scenario-title.mjs',
  'src/browser/setup-choice-icons.mts': 'web/setup-choice-icons.mjs',
  'src/browser/spell-schools.mts': 'web/spell-schools.mjs',
  'src/browser/spell-scroll.mts': 'web/spell-scroll.mjs',
  'src/browser/spell-targeting.mts': 'web/spell-targeting.mjs',
  'src/browser/town-action-icons.mts': 'web/town-action-icons.mjs',
  'src/browser/town-building-layout.mts': 'web/town-building-layout.mjs',
  'src/browser/town-building-sizes.mts': 'web/town-building-sizes.mjs',
  'src/browser/town-building-summary.mts': 'web/town-building-summary.mjs',
  'src/browser/town/eighth/building-art.mts':
    'web/town/eighth/building-art.mjs',
  'src/browser/ui/contracts.mts': 'web/ui/contracts.mjs',
  'src/browser/ui/radar-chart.mts': 'web/ui/radar-chart.mjs',
  'src/browser/war-machine-stats.mts': 'web/war-machine-stats.mjs',
}

export async function emitBrowserModule(source) {
  const { outputText } = typescript.transpileModule(source, {
    compilerOptions: {
      target: typescript.ScriptTarget.ES2022,
      module: typescript.ModuleKind.ESNext,
      verbatimModuleSyntax: true,
    },
  })
  return format(outputText, { ...prettierConfig, parser: 'babel' })
}

export async function syncBrowserModules(root, { check, modules }) {
  const stale = []
  for (const [source, target] of Object.entries(modules)) {
    const emitted = await emitBrowserModule(
      readFileSync(join(root, source), 'utf8'),
    )
    if (!check) writeFileSync(join(root, target), emitted)
    else if (readFileSync(join(root, target), 'utf8') !== emitted)
      stale.push(target)
  }
  return stale
}

export async function main(args, { root, modules, error }) {
  const stale = await syncBrowserModules(root, {
    check: args.includes('--check'),
    modules,
  })
  for (const target of stale)
    error(`${target} does not match its TypeScript source.`)
  return stale.length ? 1 : 0
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  process.exitCode = await main(process.argv.slice(2), {
    root: resolve(import.meta.dirname, '../..'),
    modules: browserModules,
    error: console.error,
  })
}
