const isFilled = (line) => !!line
export function highScorePresentation(score, language = 'en') {
  const french = language === 'fr',
    won = !!score.won
  const victory = french ? 'Victoire !' : 'Victory!'
  const defeat = french ? 'Défaite' : 'Defeat'
  const scenarios = french
    ? `${score.completedScenarios} scénarios terminés`
    : `${score.completedScenarios} scenarios completed`
  const cheats = french ? 'Partie avec codes de triche' : 'Game with cheats'
  return {
    title: won ? victory : defeat,
    queryId: score.queryId,
    lines: [
      score.name,
      score.campaign ? scenarios : '',
      french
        ? `${score.days} jours · Score : ${score.score}`
        : `${score.days} days · Score: ${score.score}`,
      score.unranked ? cheats : '',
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
