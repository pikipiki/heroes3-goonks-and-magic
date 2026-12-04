import { analyzeCppComments, cppCommentScope } from './cpp-comment-scan.mjs'

export const cppCommentBaselinePath =
  'docs/typescript-migration/cpp-comment-baseline.json'

export function inventoryCppComments(names, readFile) {
  const files = {}
  const metrics = {
    files: 0,
    comments: 0,
    commentLines: 0,
    fullCommentOnlyLines: 0,
    toolingLines: 0,
  }
  for (const name of names
    .filter((entry) => cppCommentScope.test(entry))
    .sort()) {
    const analyzed = analyzeCppComments(readFile(name))
    metrics.files += 1
    for (const [key, value] of Object.entries(analyzed.metrics))
      metrics[key] += value
    if (analyzed.metrics.comments) files[name] = analyzed.counts
  }
  return {
    schema: 1,
    scope:
      'Tracked ERA C++ sources in work/vcmi-wasm/lib/era, server/era and test/era (.h, .hpp, .cpp, .cc). Upstream VCMI sources are excluded.',
    metrics,
    files,
  }
}

export function commentGrowth(current, allowed) {
  const added = []
  for (const [file, counts] of Object.entries(current)) {
    for (const [hash, count] of Object.entries(counts)) {
      const extra = count - (allowed[file]?.[hash] ?? 0)
      if (extra > 0) added.push({ file, fingerprint: hash, extra })
    }
  }
  return added
}

function checkBaseShrinks(baseline, previousText) {
  if (previousText === null)
    return 'Baseline bootstrap: no C++ reference at the supplied base commit.'
  if (commentGrowth(baseline.files, JSON.parse(previousText).files).length)
    throw Error('The committed C++ comment baseline may only shrink.')
  return null
}

export function runCppCommentRatchet({
  mode = 'check',
  report,
  baselineText,
  previousText,
  writeBaseline,
  log,
}) {
  if (!['inventory', 'init', 'check', 'shrink'].includes(mode))
    throw Error('Use inventory, init, check or shrink.')
  if (mode === 'inventory') return log(JSON.stringify(report, null, 2))
  if (mode === 'init') {
    if (baselineText !== null)
      throw Error('C++ comment baseline already exists; use shrink.')
    writeBaseline(report)
    return log(
      `Initial C++ comment baseline recorded: ${report.metrics.comments} comments.`,
    )
  }
  const baseline = JSON.parse(baselineText ?? '{}')
  if (baseline.schema !== 1 || !baseline.files)
    throw Error('Invalid C++ comment baseline.')
  const note =
    previousText === undefined ? null : checkBaseShrinks(baseline, previousText)
  if (note) log(note)
  const added = commentGrowth(report.files, baseline.files)
  if (added.length)
    throw Error(
      `New or changed C++ comments are forbidden: ${JSON.stringify(added)}`,
    )
  const stale = commentGrowth(baseline.files, report.files)
  if (mode === 'shrink') {
    writeBaseline(report)
    return log(`C++ comment baseline reduced: ${stale.length} entries.`)
  }
  if (stale.length)
    throw Error(
      'Removed C++ comments must also leave the baseline. Run node scripts/check-cpp-comments.mjs shrink.',
    )
  return log(
    `PASS C++ comment ratchet: ${report.metrics.comments} existing comments; no additions.`,
  )
}
