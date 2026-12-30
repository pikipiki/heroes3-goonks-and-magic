interface LineCoverageFile {
  readonly filename: string
  readonly summary: { readonly lines: { readonly percent: number } }
}

interface CoverageExport {
  readonly data?: readonly { readonly files?: readonly LineCoverageFile[] }[]
}

export const newFileMinimum: number

export function relativeSource(filename: string): string | null

export function collectLineCoverage(
  reports: readonly CoverageExport[],
): Map<string, number>

export function compareCoverage(
  coverage: ReadonlyMap<string, number>,
  baseline: Readonly<Record<string, number>>,
): string[]

export function runCoverageCheck<Path extends string>(
  paths: readonly Path[],
  read: (path: Path, encoding: 'utf8') => string,
  log: Pick<Console, 'log' | 'error'>,
): boolean
