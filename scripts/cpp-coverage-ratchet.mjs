export const newFileMinimum = 80
const tolerance = 0.01

export function relativeSource(filename) {
  const marker = 'work/vcmi-wasm/'
  const normalized = filename.replaceAll('\\', '/')
  const index = normalized.lastIndexOf(marker)
  return index < 0 ? null : normalized.slice(index + marker.length)
}

export function collectLineCoverage(exports) {
  const coverage = new Map()
  for (const report of exports) {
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
  const exports = exportPaths.map((path) => JSON.parse(read(path, 'utf8')))
  const coverage = collectLineCoverage(exports)
  for (const [source, percent] of coverage)
    log.log(`${source}: ${percent.toFixed(2)} %`)
  const failures = compareCoverage(coverage, baseline)
  for (const failure of failures) log.error(`FAIL C++ coverage ${failure}`)
  return failures.length === 0
}
