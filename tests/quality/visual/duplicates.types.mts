export interface DuplicatePixels {
  duplicates: string[][]
  incomplete: string[]
}

export interface DuplicateDefinitions {
  sameId: { screen: string; suites: string[] }[]
  sameDefinition: string[][]
}

export interface DiscardedCapture {
  suite: string
  screen: string
  captures: number
  reason: string
}

export interface WorkflowSteps {
  compared: string[]
  repeated: { suite: string; total: number }[]
  missing: string[]
}

export interface DuplicateReport {
  pixels: DuplicatePixels | null
  definitions: DuplicateDefinitions
  discarded: DiscardedCapture[]
  workflow: Pick<WorkflowSteps, 'repeated' | 'missing'>
}
