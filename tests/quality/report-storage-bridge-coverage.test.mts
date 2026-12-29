import { createHash } from 'node:crypto'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'
import { afterEach, expect, it, vi } from 'vitest'

const REPORT_ARGUMENTS = process.argv
const BROWSER_WORKER = 'const ready = true;\n'
const DIALOG_SOURCE = 'const accepted = true;\n'
const BROWSER_SOURCE = `const opfsSyncWorkerSource = ${JSON.stringify(BROWSER_WORKER)};\n`
const LIBRARY_SOURCE = `const opfsSyncWorkerSource = \`${BROWSER_WORKER}\`;\n`
const MISSING_SOURCE = 'const anotherVariable = true;\n'
const directories: string[] = []

function trace(source: string): {
  sourceSha256: string
  scriptId: string
  functions: {
    functionName: string
    isBlockCoverage: boolean
    ranges: { startOffset: number; endOffset: number; count: number }[]
  }[]
} {
  const sourceSha256 = createHash('sha256').update(source).digest('hex')
  const ranges = [{ startOffset: 0, endOffset: source.length, count: 1 }]
  const functions = [{ functionName: '', isBlockCoverage: true, ranges }]

  return { sourceSha256, scriptId: 'fixture', functions }
}

async function collectReport(
  browserSource: string,
  verify: boolean,
  includeLibraryTrace: boolean,
): Promise<void> {
  const directory = await mkdtemp(join(tmpdir(), 'goonk-bridge-report-'))

  directories.push(directory)

  const sources = new Map([
    ['dialogs.js', DIALOG_SOURCE],
    ['opfs-worker.js', browserSource],
    ['libopfs.js', LIBRARY_SOURCE],
  ])

  vi.doMock('node:fs/promises', async (importOriginal) => {
    const actual = await importOriginal<typeof import('node:fs/promises')>()

    async function readSource(
      file: string,
      encoding: BufferEncoding,
    ): Promise<string> {
      const source = sources.get(basename(file))

      if (source !== undefined) {
        return source
      }

      return actual.readFile(file, encoding)
    }

    return { ...actual, readFile: readSource }
  })
  await Promise.all([
    writeFile(
      join(directory, 'dialogs.json'),
      JSON.stringify(trace(DIALOG_SOURCE)),
    ),
    writeFile(
      join(directory, 'opfs-worker.json'),
      JSON.stringify({
        wrapper: trace(browserSource),
        worker: trace(BROWSER_WORKER),
      }),
    ),
    writeFile(
      join(directory, 'libopfs.json'),
      JSON.stringify({
        wrapper: trace(LIBRARY_SOURCE),
        wasmfs: includeLibraryTrace ? trace(LIBRARY_SOURCE) : undefined,
        worker: trace(BROWSER_WORKER),
      }),
    ),
  ])

  const options = verify ? ['--check'] : []

  process.argv = [
    process.execPath,
    'report-storage-bridge-coverage',
    directory,
    ...options,
  ]
  await import('./report-storage-bridge-coverage.mjs')
}

afterEach(async () => {
  process.argv = REPORT_ARGUMENTS
  vi.doUnmock('node:fs/promises')
  vi.resetModules()
  await Promise.all(
    directories
      .splice(0)
      .map((directory) => rm(directory, { recursive: true, force: true })),
  )
})

it('checks literal and legacy template worker sources against the coverage traces', async () => {
  await expect(
    collectReport(BROWSER_SOURCE, true, true),
  ).resolves.toBeUndefined()
})

it('can collect a report before applying the coverage gate', async () => {
  await expect(
    collectReport(BROWSER_SOURCE, false, true),
  ).resolves.toBeUndefined()
})

it('refuses a generated wrapper that no longer contains a worker source', async () => {
  await expect(collectReport(MISSING_SOURCE, true, true)).rejects.toThrow(
    'No storage worker template',
  )
})

it('refuses missing WasmFS execution evidence', async () => {
  await expect(collectReport(BROWSER_SOURCE, true, false)).rejects.toThrow(
    'Coverage source hash differs',
  )
})
