type JourneyState = 'success' | 'failure' | 'cancellation' | 'resume' | 'engine'

export interface JourneyProof {
  job: string
  file: string
  test?: string
}

interface StateCoverage {
  proof?: JourneyProof[]
  notApplicable?: string
  missing?: string
  candidates?: string[]
}

type Journey = Partial<Record<JourneyState, StateCoverage>> & {
  name: string
  area: string
  code: string[]
}

export interface JourneyMatrix {
  jobs: Record<string, string[]>
  sharedModules: Record<string, string>
  acceptedGaps: string[]
  journeys: Journey[]
}

interface WorkflowSources {
  read(path: string): string
  engineLists(): string
}

interface RepositoryContext extends WorkflowSources {
  exists(path: string): boolean
  modules: string[]
  titles(file: string): ReadonlySet<unknown>
}

export const states: readonly JourneyState[]
export function workflowJob(workflow: string, name: string): string
export function journeyExists(root: string, script: string): boolean
export function calledControls(
  command: string,
  context: WorkflowSources,
): (file: string) => boolean
export function activeTestTitles(
  source: string,
  filePath?: string,
): ReadonlySet<unknown>
export function repositoryContext(root: string): RepositoryContext
export function openGaps(matrix: Pick<JourneyMatrix, 'journeys'>): string[]
export function matrixProblems(
  matrix: JourneyMatrix,
  context: RepositoryContext,
): string[]
