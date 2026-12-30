interface ScenarioFilterRow {
  readonly row: HTMLElement
  readonly name: string
}

export interface ScenarioFilterRowsFixture {
  readonly search: HTMLInputElement
  readonly list: HTMLDivElement
  readonly update: (labels: readonly string[]) => ScenarioFilterRow[]
  readonly rows: ScenarioFilterRow[]
}
