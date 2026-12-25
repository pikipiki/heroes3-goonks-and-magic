import { analyzeCppComments, cppCommentScope } from './cpp-comment-scan.mjs'

export const cppCommentBaselinePath =
  'docs/typescript-migration/cpp-comment-baseline.json'

export type CommentFiles = Record<string, Record<string, number>>

export interface CommentMetrics {
  files: number
  comments: number
  commentLines: number
  fullCommentOnlyLines: number
  toolingLines: number
}

export interface CommentReport {
  readonly schema: number
  readonly scope: string
  readonly metrics: CommentMetrics
  readonly files: CommentFiles
}

export interface CommentExcess {
  readonly file: string
  readonly fingerprint: string
  readonly extra: number
}

interface StoredBaseline {
  readonly schema: 1
  readonly files: CommentFiles
}

const hasFiles = (
  value: unknown,
): value is { readonly schema?: unknown; readonly files: CommentFiles } =>
  typeof value === 'object' &&
  value !== null &&
  'files' in value &&
  typeof value.files === 'object' &&
  value.files !== null

const isBaseline = (value: unknown): value is StoredBaseline =>
  hasFiles(value) && value.schema === 1

export function inventoryCppComments(
  names: readonly string[],
  readFile: (name: string) => string,
): CommentReport {
  const files: CommentFiles = {}
  const metrics: CommentMetrics = {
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
    metrics.comments += analyzed.metrics.comments
    metrics.commentLines += analyzed.metrics.commentLines
    metrics.fullCommentOnlyLines += analyzed.metrics.fullCommentOnlyLines
    metrics.toolingLines += analyzed.metrics.toolingLines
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

export function commentGrowth(
  current: Readonly<CommentFiles>,
  allowed: Readonly<CommentFiles>,
): CommentExcess[] {
  const added: CommentExcess[] = []
  for (const [file, counts] of Object.entries(current)) {
    for (const [hash, count] of Object.entries(counts)) {
      const extra = count - (allowed[file]?.[hash] ?? 0)
      if (extra > 0) added.push({ file, fingerprint: hash, extra })
    }
  }

  return added
}

function checkBaseShrinks(
  baseline: { readonly files: CommentFiles },
  previousText: string | null,
): string | null {
  if (previousText === null)
    return 'Baseline bootstrap: no C++ reference at the supplied base commit.'

  const previous: unknown = JSON.parse(previousText)
  if (!hasFiles(previous))
    throw TypeError('Invalid C++ comment baseline at the base commit.')

  if (commentGrowth(baseline.files, previous.files).length)
    throw Error('The committed C++ comment baseline may only shrink.')

  return null
}

export function runCppCommentRatchet(options: {
  readonly mode?: string | undefined
  readonly report: CommentReport
  readonly baselineText: string | null | undefined
  readonly previousText?: string | null | undefined
  readonly writeBaseline: (report: CommentReport) => void
  readonly log: (message: string) => unknown
}): unknown {
  const {
    mode = 'check',
    report,
    baselineText,
    previousText,
    writeBaseline,
    log,
  } = options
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

  const baseline: unknown = JSON.parse(baselineText ?? '{}')
  if (!isBaseline(baseline)) throw Error('Invalid C++ comment baseline.')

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
