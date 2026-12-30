export interface VisualJob {
  id: string
  suite: string
  source: string
  engine?: string
  language?: string
  width?: number
  screens: string[]
  status: string
  attempts: number
  images: string[]
  results?:
    | (
        | { status: string; image: string; changedPixels: number }
        | {
            status: 'identique' | 'sans-référence'
            image: string
            changedPixels?: number
          }
      )[]
    | undefined
  history: {
    status: string
    seconds?: number
    classification?: string
    missing?: string[]
  }[]
}
export interface VisualQueue {
  context: {
    mode: string
    base: { sha: string; source: string }
    baselineDir: string
    declared?: string[] | undefined
  }
  impact: { skipped: string[]; full: boolean; fullReasons: string[] }
  jobs: VisualJob[]
}
interface VisualSummary {
  run: string
  mode: string
  base: VisualQueue['context']['base']
  declared: string[]
  verdict: 'réussi' | 'échec' | 'incomplet'
  totals: Record<
    | 'jobs'
    | 'passed'
    | 'failed'
    | 'skipped'
    | 'pending'
    | 'images'
    | 'skippedScreens'
    | 'browserSeconds',
    number
  >
  impact: VisualQueue['impact']
  differences: {
    suite: string
    image: string
    changedPixels: number
    declared: boolean
    diff: string
    expected: string
    actual: string
    job: string
  }[]
  undeclared: number
  unreferenced: { suite: string; image: string }[]
  failures: {
    job: string
    source: string
    classification: string
    attempts: number
    error: string
    missing: string[]
    log: string
    retry: string
  }[]
  flaky: { job: string; classifications: (string | undefined)[] }[]
}
export function analyzeRun(queue: VisualQueue, runDir: string): VisualSummary
export function renderMarkdown(summary: VisualSummary): string
export function writeReport(
  queue: VisualQueue,
  runDir: string,
): { summary: VisualSummary; markdown: string }
