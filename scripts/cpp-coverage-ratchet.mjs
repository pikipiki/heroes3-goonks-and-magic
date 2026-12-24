export const newFileMinimum = 80
const tolerance = 0.01
const isBaseline = (value) => typeof value === 'object' && value !== null
const isReport = (value) => typeof value === 'object' && value !== null
export function relativeSource(filename) {
  const marker = 'work/vcmi-wasm/'
  const normalized = filename.replaceAll('\\', '/')
  const index = normalized.lastIndexOf(marker)
  return index < 0 ? null : normalized.slice(index + marker.length)
}
export function collectLineCoverage(reports) {
  const coverage = new Map()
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
export function compareCoverage(coverage, baseline) {
  const failures = []
  for (const [source, percent] of coverage) {
    const expected = baseline[source] ?? newFileMinimum
    if (percent + tolerance < expected)
      failures.push(`${source}: ${percent.toFixed(2)} % < ${expected} %`)
  }
  return failures
}
export function runCoverageCheck(paths, read, log) {
  const [baselinePath, ...exportPaths] = paths
  const baseline = JSON.parse(read(baselinePath, 'utf8'))
  const stored = exportPaths.map((path) => JSON.parse(read(path, 'utf8')))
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
