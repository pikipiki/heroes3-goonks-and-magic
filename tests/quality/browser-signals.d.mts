type DiagnosticCounts = Record<string, number>
type CountDiagnostics = (source: string, filePath: string) => number

interface BaselineSettings {
  baseline: string
  label?: string
  current: Readonly<DiagnosticCounts>
  inheritedRules?: (source: string, filePath: string) => readonly string[]
}

export const signalBaseline: 'tests/quality/browser-signal-baseline.json'
export function countSignals(source: string, filePath: string): number
export function signalProblems(
  current: Readonly<DiagnosticCounts>,
  reference: Readonly<DiagnosticCounts>,
  previous?: Readonly<DiagnosticCounts>,
  label?: string,
): string[]
export function countedFiles<Value>(
  directory: string,
  count: (source: string, filePath: string) => Value,
  pattern?: RegExp,
): Record<string, Value>
export function countMigratedFiles(
  directory: string,
  count: CountDiagnostics,
  base?: string,
): DiagnosticCounts
export function currentSignals(base?: string): DiagnosticCounts
export function reportCounts(
  settings: BaselineSettings,
  options: readonly string[],
  base?: string,
): number
export function reportBrowserSignals(
  options: readonly string[],
  base?: string,
): number
