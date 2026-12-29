import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Script } from 'node:vm'

import { buildSync } from 'esbuild'
import typescript from '../tests/quality/node_modules/typescript/lib/typescript.js'

const REPOSITORY = new URL('../', import.meta.url)
const NATIVE_ROOT = 'work/vcmi-wasm/lib/html5/'
const WORKER_SOURCE = 'storage-worker/opfs-worker.mts'

export const NATIVE_BRIDGE_OUTPUTS = [
  NATIVE_ROOT + 'dialogs.js',
  NATIVE_ROOT + 'opfs-worker.js',
  NATIVE_ROOT + 'libopfs.js',
]

function nativeFile(name: string): URL {
  return new URL(NATIVE_ROOT + name, REPOSITORY)
}

function bundle(
  source: string,
  format: 'iife' | 'esm',
  define: Record<string, string>,
  minifySyntax = false,
): string {
  const { outputFiles } = buildSync({
    absWorkingDir: fileURLToPath(REPOSITORY),
    entryPoints: [fileURLToPath(nativeFile(source))],
    format,
    define,
    minifySyntax,
    bundle: true,
    write: false,
    legalComments: 'inline',
    target: 'es2022',
  })
  const [output] = outputFiles
  if (!output || outputFiles.length !== 1) {
    throw new Error('OPFS requires one compiled file for ' + source)
  }

  return output.text
}

function workerText(browser: boolean): string {
  return bundle(
    WORKER_SOURCE,
    'iife',
    { GOONK_OPFS_BROWSER_VARIANT: JSON.stringify(browser) },
    true,
  )
}

function dialogs(): string {
  const filename = fileURLToPath(nativeFile('dialogs.mts'))
  const source = readFileSync(filename, 'utf8')
  const { outputText } = typescript.transpileModule(source, {
    fileName: filename,
    compilerOptions: {
      target: typescript.ScriptTarget.ES2022,
      module: typescript.ModuleKind.ESNext,
      verbatimModuleSyntax: true,
    },
  })
  const classic = outputText.replace(/\nexport \{\};\s*$/u, '\n')
  new Script(classic, { filename })

  return classic
}

function bridgeSources(): Map<string, string> {
  const browserWorker = workerText(true)
  const libraryWorker = workerText(false)
  const browser = bundle('opfs-bridge.mts', 'esm', {
    GOONK_OPFS_BROWSER_WORKER_TEXT: JSON.stringify(browserWorker),
  })
  const library = bundle('libopfs.mts', 'iife', {
    GOONK_OPFS_LIBRARY_WORKER_TEXT: JSON.stringify(libraryWorker),
  })
  new Script(library, { filename: 'libopfs.js' })

  return new Map([
    [NATIVE_ROOT + 'dialogs.js', dialogs()],
    [NATIVE_ROOT + 'opfs-worker.js', browser],
    [NATIVE_ROOT + 'libopfs.js', library],
  ])
}

function synchronizeNativeBridges(check: boolean): number {
  let errors = 0
  for (const [file, contents] of bridgeSources()) {
    const target = new URL(file, REPOSITORY)
    if (readFileSync(target, 'utf8') === contents) {
      continue
    }

    if (check) {
      console.error(file + ' differs from its TypeScript source')
      errors++
    } else {
      writeFileSync(target, contents)
    }
  }

  return errors === 0 ? 0 : 1
}

const isEntry =
  resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)
if (isEntry) {
  process.exitCode = synchronizeNativeBridges(process.argv.includes('--check'))
}
