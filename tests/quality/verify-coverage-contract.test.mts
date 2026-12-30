import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { expect, test, vi } from 'vitest'

interface CoverageMetric {
  total: number
  covered: number
  pct: number
}

interface CoverageMetrics {
  lines: CoverageMetric | undefined
  statements: CoverageMetric | undefined
  functions: CoverageMetric | undefined
  branches: CoverageMetric | undefined
}

function completeMetrics(): CoverageMetrics {
  return {
    lines: { total: 1, covered: 1, pct: 100 },
    statements: { total: 1, covered: 1, pct: 100 },
    functions: { total: 0, covered: 0, pct: 100 },
    branches: { total: 0, covered: 0, pct: 100 },
  }
}

async function withFixture(
  metrics: CoverageMetrics,
  verify: (load: () => Promise<unknown>) => Promise<void>,
  { useDefault = false }: { useDefault?: boolean } = {},
): Promise<void> {
  const directory = mkdtempSync(join(tmpdir(), 'coverage-contract-'))
  const previousArgv = process.argv

  try {
    const source = join(directory, 'fixture.mjs')
    const report = join(directory, 'fixture-report.json')
    const fixtureModule = pathToFileURL(source).href

    writeFileSync(source, 'export const fixture = 1\n')
    writeFileSync(report, JSON.stringify({ [source]: metrics }))
    vi.resetModules()
    vi.doMock('./covered-modules.mts', () => ({
      coveredModules: [fixtureModule],
    }))
    process.argv = useDefault
      ? previousArgv.slice(0, 2)
      : [...previousArgv.slice(0, 2), report]

    if (useDefault) {
      const expected = new URL(
        './coverage/coverage-summary.json',
        import.meta.url,
      )

      vi.doMock('node:fs', async (importOriginal) => {
        const actual = await importOriginal<typeof import('node:fs')>()

        return {
          ...actual,
          readFileSync(
            filename: Parameters<typeof actual.readFileSync>[0],
            encoding: Parameters<typeof actual.readFileSync>[1],
          ) {
            expect(filename).toEqual(expected)
            expect(encoding).toBe('utf8')

            return actual.readFileSync(report, encoding)
          },
        }
      })
    }

    await verify(() => import('./verify-coverage.mjs'))
  } finally {
    process.argv = previousArgv
    vi.doUnmock('./covered-modules.mts')
    vi.doUnmock('node:fs')
    vi.resetModules()
    rmSync(directory, { recursive: true, force: true })
  }
}

test('accepts complete executable lines and statements with no functions or branches', async () => {
  await withFixture(completeMetrics(), async (load) => {
    await expect(load()).resolves.toBeDefined()
  })
})

test('loads the documented default report path when no CLI report is given', async () => {
  await withFixture(
    completeMetrics(),
    async (load) => {
      await expect(load()).resolves.toBeDefined()
    },
    { useDefault: true },
  )
})

test.each([
  ['missing metric', 'lines', undefined],
  ['empty lines', 'lines', { total: 0, covered: 0, pct: 100 }],
  ['empty statements', 'statements', { total: 0, covered: 0, pct: 100 }],
  ['missing covered items', 'branches', { total: 2, covered: 1, pct: 100 }],
  ['inconsistent percentage', 'functions', { total: 1, covered: 1, pct: 99 }],
])('rejects %s', async (_label, metric, value) => {
  const metrics = { ...completeMetrics(), [metric]: value }

  await withFixture(metrics, async (load) => {
    await expect(load()).rejects.toThrow(
      `Expected complete, nonempty ${metric} coverage`,
    )
  })
})
