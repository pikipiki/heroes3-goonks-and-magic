import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { format } from 'prettier'
import typescript from 'typescript'
import prettierConfig from '../../prettier.config.mts'
import {
  emitTemporaryStartupCatalogue,
  TEMPORARY_STARTUP_INPUT,
  TEMPORARY_STARTUP_OUTPUT,
} from '../../src/scripts/temporary-startup-catalogue.mts'
import { isBrowserSource, storedModule } from './browser-module-paths.mts'

const sourceFolders = ['src/browser', 'src/scripts']

export const browserSources = (root: string): string[] =>
  sourceFolders
    .filter((folder) => existsSync(join(root, folder)))
    .flatMap((folder) =>
      readdirSync(join(root, folder), { recursive: true }).map(
        (name) => `${folder}/${name}`,
      ),
    )
    .filter(isBrowserSource)
    .sort()

export async function emitBrowserModule(source: string): Promise<string> {
  const { outputText } = typescript.transpileModule(source, {
    compilerOptions: {
      target: typescript.ScriptTarget.ES2022,
      module: typescript.ModuleKind.ESNext,
      verbatimModuleSyntax: true,
    },
  })

  return format(outputText, { ...prettierConfig, parser: 'babel' })
}

function syncOutput(
  root: string,
  target: string,
  emitted: string,
  check: boolean,
): boolean {
  const path = join(root, target)
  if (existsSync(path) && readFileSync(path, 'utf8') === emitted) return false

  if (!check) {
    mkdirSync(dirname(path), { recursive: true })
    writeFileSync(path, emitted)
  }

  return true
}

export async function syncBrowserModules(
  root: string,
  { check }: { readonly check: boolean },
): Promise<string[]> {
  const stale = []
  const cataloguePath = join(root, TEMPORARY_STARTUP_INPUT)
  const hasCatalogue = existsSync(cataloguePath)
  const generatedWeb =
    hasCatalogue || existsSync(join(root, 'generated', 'web'))

  for (const source of browserSources(root)) {
    const target = storedModule(source, generatedWeb)
    const emitted = await emitBrowserModule(
      readFileSync(join(root, source), 'utf8'),
    )
    if (syncOutput(root, target, emitted, check)) stale.push(target)
  }

  if (hasCatalogue) {
    const catalogue: unknown = JSON.parse(readFileSync(cataloguePath, 'utf8'))
    const emitted = emitTemporaryStartupCatalogue(catalogue)
    if (syncOutput(root, TEMPORARY_STARTUP_OUTPUT, emitted, check)) {
      stale.push(TEMPORARY_STARTUP_OUTPUT)
    }
  }

  return stale
}

export async function main(
  args: readonly string[],
  {
    root,
    log,
    error,
  }: {
    readonly root: string
    readonly log: (message: string) => void
    readonly error: (message: string) => void
  },
): Promise<number> {
  const check = args.includes('--check')
  const stale = await syncBrowserModules(root, { check })
  for (const target of stale)
    if (check) error(`${target} does not match its TypeScript source.`)
    else log(`${target} written`)

  return check && stale.length ? 1 : 0
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  process.exitCode = await main(process.argv.slice(2), {
    root: resolve(import.meta.dirname, '../..'),
    log: console.log,
    error: console.error,
  })
}
