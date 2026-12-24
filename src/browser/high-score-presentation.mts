export interface HighScore {
  readonly name?: string
  readonly playerName?: string
  readonly queryId?: number
  readonly won?: boolean
  readonly campaign?: boolean
  readonly unranked?: boolean
  readonly completedScenarios?: number
  readonly days?: number
  readonly score?: number
}

export interface HighScoreDialog {
  readonly kind: 'extended'
  readonly queryId: number | undefined
  readonly inputLabel: string
  readonly draft: { readonly text: string; readonly selection: number }
  readonly canCancel: boolean
  readonly choices: readonly never[]
}

export interface HighScorePresentation {
  readonly title: string
  readonly queryId: number | undefined
  readonly lines: readonly string[]
  readonly scriptDialog?: HighScoreDialog
}

const isFilled = (line: string | undefined): line is string => !!line

export function highScorePresentation(
  score: HighScore,
  language = 'en',
): HighScorePresentation {
  const french = language === 'fr',
    won = !!score.won
  return {
    title: won
      ? french
        ? 'Victoire !'
        : 'Victory!'
      : french
        ? 'Défaite'
        : 'Defeat',
    queryId: score.queryId,
    lines: [
      score.name,
      score.campaign
        ? french
          ? `${score.completedScenarios} scénarios terminés`
          : `${score.completedScenarios} scenarios completed`
        : '',
      french
        ? `${score.days} jours · Score : ${score.score}`
        : `${score.days} days · Score: ${score.score}`,
      score.unranked
        ? french
          ? 'Partie avec codes de triche'
          : 'Game with cheats'
        : '',
    ].filter(isFilled),
    ...(won
      ? {
          scriptDialog: {
            kind: 'extended',
            queryId: score.queryId,
            inputLabel: french ? 'Nom' : 'Name',
            draft: { text: score.playerName || '', selection: 0 },
            canCancel: true,
            choices: [],
          },
        }
      : {}),
  }
}
