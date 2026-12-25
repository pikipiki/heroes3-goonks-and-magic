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
import prettierConfig from '../../prettier.config.mjs'
import { isBrowserSource, storedModule } from './browser-module-paths.mts'

const sourceFolders = ['src/browser', 'src/scripts']

export const browserSources = (root) =>
  sourceFolders
    .filter((folder) => existsSync(join(root, folder)))
    .flatMap((folder) =>
      readdirSync(join(root, folder), { recursive: true }).map(
        (name) => `${folder}/${name}`,
      ),
    )
    .filter(isBrowserSource)
    .sort()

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

export async function syncBrowserModules(root, { check }) {
  const stale = []
  const generatedWeb = existsSync(join(root, 'generated', 'web'))

  for (const source of browserSources(root)) {
    const target = storedModule(source, generatedWeb)
    const path = join(root, target)
    const emitted = await emitBrowserModule(
      readFileSync(join(root, source), 'utf8'),
    )
    if (existsSync(path) && readFileSync(path, 'utf8') === emitted) continue
    stale.push(target)
    if (check) continue
    mkdirSync(dirname(path), { recursive: true })
    writeFileSync(path, emitted)
  }
  return stale
}

export async function main(args, { root, log, error }) {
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
