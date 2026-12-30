export interface HighScore {
  readonly name?: string
  readonly playerName?: string
  readonly queryId: number
  readonly won?: boolean
  readonly campaign?: boolean
  readonly unranked?: boolean
  readonly completedScenarios?: number
  readonly days?: number
  readonly score?: number
}

export interface UnboundDefeat extends Omit<HighScore, 'queryId' | 'won'> {
  readonly queryId?: undefined
  readonly won?: false
}

export interface HighScoreDialog {
  readonly kind: 'extended'
  readonly queryId: number
  readonly inputLabel: string
  readonly draft: { readonly text: string; readonly selection: number }
  readonly canCancel: boolean
  readonly choices: readonly never[]
}

export interface UnboundDefeatPresentation {
  readonly title: string
  readonly queryId: undefined
  readonly lines: readonly string[]
  readonly scriptDialog?: undefined
}

export interface ScoreDisplay {
  readonly title: string
  readonly queryId: number | undefined
  readonly lines: readonly string[]
  readonly scriptDialog?: HighScoreDialog | undefined
}

export interface HighScorePresentation extends ScoreDisplay {
  readonly queryId: number
  readonly scriptDialog?: HighScoreDialog
}
