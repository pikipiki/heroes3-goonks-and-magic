export interface ProgressionChoice {
  label: string
  selectable: boolean
  selected: boolean
  familyId?: number
  familyName?: string
}

export interface ProgressionState {
  mode: string
  windowToken: number
  dialogPresentation: {
    progression: string
    queryId: number
    title: string
    choices: ProgressionChoice[]
    lines: string[]
  }
}
