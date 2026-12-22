import { readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { format } from 'prettier'
import typescript from 'typescript'
import prettierConfig from '../../prettier.config.mjs'

export const browserModules = {
  'src/browser/cheat-codes.mts': 'web/cheat-codes.mjs',
  'src/browser/faction-art.mts': 'web/faction-art.mjs',
  'src/browser/game-text.mts': 'web/game-text.mjs',
  'src/browser/high-score-presentation.mts': 'web/high-score-presentation.mjs',
  'src/browser/menu-launch.mts': 'web/menu-launch.mjs',
  'src/browser/native-dialog.mts': 'web/native-dialog.mjs',
  'src/browser/runtime-manifest.mts': 'web/runtime-manifest.mjs',
  'src/browser/scenario-details.mts': 'web/scenario-details.mjs',
  'src/browser/scenario-title.mts': 'web/scenario-title.mjs',
  'src/browser/setup-choice-icons.mts': 'web/setup-choice-icons.mjs',
  'src/browser/town-action-icons.mts': 'web/town-action-icons.mjs',
  'src/browser/town-building-layout.mts': 'web/town-building-layout.mjs',
  'src/browser/town-building-sizes.mts': 'web/town-building-sizes.mjs',
  'src/browser/town-building-summary.mts': 'web/town-building-summary.mjs',
  'src/browser/town/eighth/building-art.mts':
    'web/town/eighth/building-art.mjs',
  'src/browser/ui/contracts.mts': 'web/ui/contracts.mjs',
  'src/browser/ui/radar-chart.mts': 'web/ui/radar-chart.mjs',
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
