export type JourneyState =
  'success' | 'failure' | 'cancellation' | 'resume' | 'engine'

export interface JourneyProof {
  job: string
  file: string
  test?: string
}

export interface StateCoverage {
  proof?: JourneyProof[]
  notApplicable?: string
  missing?: string
  candidates?: string[]
}

export type Journey = Partial<Record<JourneyState, StateCoverage>> & {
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

export interface WorkflowSources {
  read(path: string): string
  engineLists(): string
}

export interface RepositoryContext extends WorkflowSources {
  exists(path: string): boolean
  modules: string[]
  titles(file: string): ReadonlySet<unknown>
}

export type Reader = WorkflowSources['read']
export type Control = (file: string) => boolean
export type JobCallers = Record<string, { caller: string; calls: Control }[]>
