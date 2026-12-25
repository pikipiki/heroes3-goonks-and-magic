export const newFileMinimum = 80
const tolerance = 0.01

export interface CoverageEntry {
  readonly filename: string
  readonly summary: {
    readonly lines: {
      readonly percent: number
    }
  }
}

export interface CoverageReport {
  readonly data?:
    | readonly (
        { readonly files?: readonly CoverageEntry[] | null } | undefined
      )[]
    | null
}

type ReadText = (file: string | undefined, encoding: 'utf8') => string

const isBaseline = (
  value: unknown,
): value is Readonly<Record<string, number>> =>
  typeof value === 'object' && value !== null

const isReport = (value: unknown): value is CoverageReport =>
  typeof value === 'object' && value !== null

export function relativeSource(filename: string): string | null {
  const marker = 'work/vcmi-wasm/'
  const normalized = filename.replaceAll('\\', '/')
  const index = normalized.lastIndexOf(marker)

  return index < 0 ? null : normalized.slice(index + marker.length)
}

export function collectLineCoverage(
  reports: readonly CoverageReport[],
): Map<string, number> {
  const coverage = new Map<string, number>()
  for (const report of reports) {
    for (const entry of report.data?.[0]?.files ?? []) {
      const source = relativeSource(entry.filename)
      if (!source || source.startsWith('test/')) continue

      const percent = entry.summary.lines.percent
      coverage.set(source, Math.max(coverage.get(source) ?? 0, percent))
    }
  }

  return coverage
}

export function compareCoverage(
  coverage: ReadonlyMap<string, number>,
  baseline: Readonly<Record<string, number>>,
): string[] {
  const failures: string[] = []
  for (const [source, percent] of coverage) {
    const expected = baseline[source] ?? newFileMinimum
    if (percent + tolerance < expected)
      failures.push(`${source}: ${percent.toFixed(2)} % < ${expected} %`)
  }

  return failures
}

export function runCoverageCheck(
  paths: readonly string[],
  read: ReadText,
  log: Pick<Console, 'log' | 'error'>,
): boolean {
  const [baselinePath, ...exportPaths] = paths
  const baseline: unknown = JSON.parse(read(baselinePath, 'utf8'))
  const stored = exportPaths.map((path): unknown =>
    JSON.parse(read(path, 'utf8')),
  )
  if (!isBaseline(baseline)) throw TypeError('Invalid C++ coverage baseline.')

  const reports = stored.map((report) => {
    if (!isReport(report)) throw TypeError('Invalid C++ coverage export.')

    return report
  })
  const coverage = collectLineCoverage(reports)
  for (const [source, percent] of coverage)
    log.log(`${source}: ${percent.toFixed(2)} %`)

  const failures = compareCoverage(coverage, baseline)
  for (const failure of failures) log.error(`FAIL C++ coverage ${failure}`)

  return failures.length === 0
}
