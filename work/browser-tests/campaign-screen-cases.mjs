import assert from 'node:assert/strict'

const score = {
  queryId: 71,
  name: 'Long Live the Queen',
  campaign: true,
  completedScenarios: 3,
  days: 48,
  score: 235,
  playerName: 'Catherine',
}

export const campaignScreenCases = [
  ['campaign-empty', { mode: 'campaign', campaigns: [] }],
  [
    'campaign-score-victory',
    {
      mode: 'dialog',
      dialogKind: 'high-score',
      campaignPending: true,
      highScore: { ...score, won: true },
    },
  ],
  [
    'campaign-score-defeat',
    {
      mode: 'dialog',
      dialogKind: 'high-score',
      campaignPending: true,
      highScore: { ...score, won: false, score: 109 },
    },
  ],
  [
    'campaign-score-unranked',
    {
      mode: 'dialog',
      dialogKind: 'high-score',
      campaignPending: true,
      highScore: { ...score, won: true, unranked: true },
    },
  ],
]

export async function assertCampaignScreen(page, screen, language) {
  if (screen === 'campaign-empty') {
    const catalogue = page.locator('.campaign-list')
    await catalogue.locator('p').waitFor()
    assert.equal(await catalogue.locator('[data-campaign]').count(), 0)
    return
  }
  const scorePanel = page.locator('.dialog-presentation:visible')
  const victory = screen !== 'campaign-score-defeat'
  const title = victory
    ? language === 'fr'
      ? 'Victoire !'
      : 'Victory!'
    : language === 'fr'
      ? 'Défaite'
      : 'Defeat'
  await scorePanel.getByText(title, { exact: true }).waitFor()
  await scorePanel.getByText(score.name, { exact: true }).waitFor()
  const name = scorePanel.locator('[data-campaign-input]')
  if (victory) {
    assert.equal(await name.inputValue(), score.playerName)
    await name.fill('Catherine Ironfist')
    assert.equal(await name.inputValue(), 'Catherine Ironfist')
  } else {
    assert.equal(await name.count(), 0)
  }
  if (screen === 'campaign-score-unranked')
    await scorePanel
      .getByText(
        language === 'fr' ? 'Partie avec codes de triche' : 'Game with cheats',
        { exact: true },
      )
      .waitFor()
}
