import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import typescript from 'typescript'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { isBrowserSource, servedModule } from './browser-module-paths.mts'
import {
  browserSources,
  emitBrowserModule,
  main,
  syncBrowserModules,
} from './browser-modules.mts'
import { required } from '../../src/browser/required-value.mts'

interface MockDouble {
  (message: string): void
  mock: {
    calls: unknown[][]
  }
}

interface OutputDouble {
  root: string
  log: MockDouble
  error: MockDouble
}

const FULL_REPOSITORY_TIMEOUT_MS = 60_000
const projectRoot = resolve(import.meta.dirname, '../..')
const toolPath = fileURLToPath(
  new URL('./browser-modules.mts', import.meta.url),
)
const originalArgv = process.argv
const originalExitCode = process.exitCode
let root: string
let output: OutputDouble

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'browser-modules-'))
  output = {
    root,
    log: vi.fn<(message: string) => void>(),
    error: vi.fn<(message: string) => void>(),
  }
  mkdirSync(join(root, 'src/browser/town'), { recursive: true })
  mkdirSync(join(root, 'web'))
  writeFileSync(
    join(root, 'src/browser/double.mts'),
    'export const double = (value: number): number => value * 2\n',
  )
  writeFileSync(join(root, 'src/browser/data.d.mts'), 'export {}\n')
  writeFileSync(join(root, 'web/double.mjs'), 'export const outdated = true\n')
})

afterEach(() => {
  process.argv = originalArgv
  process.exitCode = originalExitCode
  vi.restoreAllMocks()
  vi.resetModules()
  rmSync(root, { recursive: true, force: true })
})

it('serves each typed source at its former address', () => {
  expect(servedModule('src/browser/town/names.mts')).toBe('web/town/names.mjs')
  expect(isBrowserSource('src/browser/town/names.mts')).toBe(true)
  expect(servedModule('src/scripts/pages.mts')).toBe('scripts/pages.mjs')
  expect(isBrowserSource('src/scripts/pages.mts')).toBe(true)

  for (const path of [
    'src/browser/names.d.mts',
    'src/browser/names.types.mts',
    'src/ui/names.mts',
    'web/names.mjs',
  ]) {
    expect(isBrowserSource(path)).toBe(false)
    expect(servedModule(path)).toBe(path)
  }
})

it('emits plain modules without types and in a reproducible way', async () => {
  const source = `import type { Hero } from './hero.mjs'
import { size } from './size.mjs'
export const width = (hero: Hero): number => size(hero)
`
  const emitted = await emitBrowserModule(source)

  expect(emitted).toBe(
    "import { size } from './size.mjs'\nexport const width = (hero) => size(hero)\n",
  )
  expect(await emitBrowserModule(source)).toBe(emitted)
})

it('reports outdated and missing modules without writing them', async () => {
  writeFileSync(
    join(root, 'src/browser/town/names.mts'),
    'export const names: readonly string[] = []\n',
  )

  expect(await main(['--check'], output)).toBe(1)
  expect(output.error.mock.calls).toEqual([
    ['web/double.mjs does not match its TypeScript source.'],
    ['web/town/names.mjs does not match its TypeScript source.'],
  ])
  expect(readFileSync(join(root, 'web/double.mjs'), 'utf8')).toContain(
    'outdated',
  )
  expect(await main([], output)).toBe(0)
  expect(readFileSync(join(root, 'web/town/names.mjs'), 'utf8')).toBe(
    'export const names = []\n',
  )
})

it('writes a module once and then accepts it', async () => {
  expect(await main([], output)).toBe(0)
  expect(await main([], output)).toBe(0)
  expect(await main(['--check'], output)).toBe(0)
  expect(output.log.mock.calls).toEqual([['web/double.mjs written']])
  expect(output.error).not.toHaveBeenCalled()
})

it('writes and checks a temporary startup catalogue in generated web', async () => {
  const catalogues = join(root, 'src/scripts/catalogues')
  const relativePath = 'generated/web/temporary-startup.mjs'

  mkdirSync(catalogues, { recursive: true })
  writeFileSync(
    join(catalogues, 'temporary-startup-reads.json'),
    JSON.stringify({ startupReads: [['startup.dat', 4]], gameplayReads: [] }),
  )

  const outdated = await syncBrowserModules(root, { check: true })

  await syncBrowserModules(root, { check: false })

  const current = await syncBrowserModules(root, { check: true })

  expect(outdated).toContain(relativePath)
  expect(current).toEqual([])
  expect(readFileSync(join(root, relativePath), 'utf8')).toBe(
    'export default [["startup.dat",4]];\nexport const gameplayReads = [];\n',
  )
})

it(
  'keeps the published modules identical to their sources',
  async () => {
    expect(await syncBrowserModules(projectRoot, { check: true })).toEqual([])
  },
  FULL_REPOSITORY_TIMEOUT_MS,
)

it('checks the repository when executed directly', async () => {
  process.argv = [process.execPath, toolPath, '--check']
  vi.resetModules()
  await import('./browser-modules.mts')

  expect(process.exitCode).toBe(0)
})

const typeConfig = (
  family: string,
): ReturnType<typeof typescript.getParsedCommandLineOfConfigFile> =>
  typescript.getParsedCommandLineOfConfigFile(
    join(projectRoot, `tsconfig.${family}.json`),
    {},
    { ...typescript.sys, onUnRecoverableConfigFileDiagnostic: vi.fn() },
  )

it.each(['browser', 'scripts'])('type checks every %s source', (family) => {
  const { options, fileNames } = required(typeConfig(family), 'type config')

  expect(options).toMatchObject({
    strict: true,
    noUncheckedIndexedAccess: true,
    exactOptionalPropertyTypes: true,
  })

  const sources = browserSources(projectRoot).filter((source) =>
    source.startsWith(`src/${family}/`),
  )

  expect(sources).not.toHaveLength(0)
  expect(fileNames).toEqual(
    expect.arrayContaining(sources.map((source) => join(projectRoot, source))),
  )
})

it('refuses invalid calls between typed modules', () => {
  const config = required(typeConfig('browser'), 'type config')
  const probe = join(root, 'src/browser/probe.mts')

  const pilot = (name: string): string =>
    join(projectRoot, 'src/browser', `${name}.mjs`)

  writeFileSync(
    probe,
    `import { bulkTransferSummary } from '${pilot('army-transfer')}'
import { nativeDialogTarget } from '${pilot('native-dialog')}'
import { assertRuntimeManifest } from '${pilot('runtime-manifest')}'
bulkTransferSummary({ id: 'hero' }, null)
nativeDialogTarget(null, null, '390', 600)
export const size: number = assertRuntimeManifest({}, '', '').wasm
export const { count } = bulkTransferSummary(null, null)
`,
  )

  const program = typescript.createProgram([probe], config.options)
  const lines = typescript
    .getPreEmitDiagnostics(program)
    .map(({ file, start }): number => {
      if (file === undefined || start === undefined) {
        throw new Error('Missing diagnostic location')
      }

      return file.getLineAndCharacterOfPosition(start).line + 1
    })

  expect(lines).toEqual([4, 5, 6])
})

it('emits into generated/web before the site copies to the public path', async () => {
  const generated = join(root, 'generated/web')

  mkdirSync(generated, { recursive: true })
  mkdirSync(join(root, 'src/scripts'))
  writeFileSync(join(root, 'src/scripts/example.mts'), 'export {}\n')

  expect(await main([], output)).toBe(0)
  expect(readFileSync(join(generated, 'double.mjs'), 'utf8')).toBe(
    'export const double = (value) => value * 2\n',
  )
  expect(readFileSync(join(root, 'web/double.mjs'), 'utf8')).toContain(
    'outdated',
  )
  expect(readFileSync(join(root, 'scripts/example.mjs'), 'utf8')).toBe(
    'export {}\n',
  )
})
