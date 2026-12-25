import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, expect, it, vi } from 'vitest'

const ROOT = fileURLToPath(new URL('../..', import.meta.url))
const OUTPUT = join(tmpdir(), 'goonk-coverage-inventory-fixture')
const INVENTORY_FILE = join(
  ROOT,
  'docs/typescript-migration/inventory-baseline.csv',
)
const COVERAGE = join(OUTPUT, 'coverage-summary.json')
const HEADER = 'path,extension,area,sha256,bytes,disposition\n'
const RECORDS = [
  'web/relocated.mjs,.mjs,web,digest,1,active_source',
  'web/handwritten.mjs,.mjs,web,digest,1,active_source',
  'src/partial.mjs,.mjs,src,digest,1,active_source',
  'docs/notes.mjs,.mjs,docs,digest,1,historical_evidence',
]
const MODULES = ['generated/web/relocated.mjs']
const INVENTORY = HEADER + RECORDS.join('\n') + '\n'
const FULL = {
  lines: { total: 1, covered: 1 },
  statements: { total: 1, covered: 1 },
  functions: { total: 1, covered: 1 },
  branches: { total: 1, covered: 1 },
}
const PARTIAL = { ...FULL, branches: { total: 2, covered: 1 } }
const REPORT = {
  [join(ROOT, 'generated/web/relocated.mjs')]: FULL,
  [join(ROOT, 'web/handwritten.mjs')]: FULL,
  [join(ROOT, 'src/partial.mjs')]: PARTIAL,
}

function commandResult(
  command: string,
  argumentsList: readonly string[],
): string {
  const readsRevision = command === 'git' && argumentsList[0] === 'rev-parse'

  return readsRevision ? 'fixture-revision\n' : '\n'
}

const RUN_COMMAND = vi.fn(commandResult)
const WRITE_OUTPUT = vi.fn<(target: string, content: string) => void>()

async function measure(inventory: string, report: object): Promise<void> {
  const fixture = new Map([
    [INVENTORY_FILE, inventory],
    [COVERAGE, JSON.stringify(report)],
  ])

  function readFile(file: string): string {
    const contents = fixture.get(file)

    if (contents === undefined) {
      throw new Error(`Unexpected fixture read: ${file}`)
    }

    return contents
  }

  function outputDirectory(): string {
    return OUTPUT
  }

  vi.doMock('node:child_process', () => ({ execFileSync: RUN_COMMAND }))
  vi.doMock('node:fs', () => ({
    mkdtempSync: outputDirectory,
    readFileSync: readFile,
    writeFileSync: WRITE_OUTPUT,
  }))
  vi.doMock('./covered-modules.mjs', () => ({ coveredModules: MODULES }))

  await import('./coverage-inventory.mjs')
}

afterEach(() => {
  vi.doUnmock('node:child_process')
  vi.doUnmock('node:fs')
  vi.doUnmock('./covered-modules.mjs')
  vi.resetModules()
  vi.clearAllMocks()
})

it('measures moved browser modules while retaining their historical scope', async () => {
  const executionOptions = { cwd: ROOT, stdio: 'inherit' }

  await measure(INVENTORY, REPORT)

  expect(RUN_COMMAND).toHaveBeenNthCalledWith(
    1,
    process.execPath,
    expect.arrayContaining([
      '--coverage.include=generated/web/relocated.mjs',
      '--coverage.include=web/handwritten.mjs',
      '--coverage.include=src/partial.mjs',
    ]),
    executionOptions,
  )
  expect(RUN_COMMAND).not.toHaveBeenCalledWith(
    process.execPath,
    expect.arrayContaining(['--coverage.include=web/relocated.mjs']),
    executionOptions,
  )
  expect(WRITE_OUTPUT).toHaveBeenCalledWith(
    join(OUTPUT, 'active-scope.json'),
    expect.stringContaining('"file": "src/partial.mjs"'),
  )
})

it('rejects a header that differs from the historical inventory', async () => {
  await expect(measure('path,role\n', REPORT)).rejects.toThrow(
    'Unrecognized G0 inventory columns',
  )
})

it.each([
  'bad path.mjs,.mjs,src,digest,1,active_source',
  'src/file.mjs,,src,digest,1,active_source',
  'src/file.mjs,.mjs,,digest,1,active_source',
  'src/file.mjs,.mjs,src,,1,active_source',
  'src/file.mjs,.mjs,src,digest,,active_source',
  'src/file.mjs,.mjs,src,digest,1,wrong,active_source',
])('rejects a malformed source entry %s', async (entry) => {
  await expect(measure(HEADER + entry, REPORT)).rejects.toThrow(
    'Invalid active source entry',
  )
})

it('rejects a missing measurement and names the historical path', async () => {
  await expect(measure(INVENTORY, {})).rejects.toThrow(
    'No coverage measurement for web/relocated.mjs',
  )
})
