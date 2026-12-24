const isFilled = (line) => !!line
export function highScorePresentation(score, language = 'en') {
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
