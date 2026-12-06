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
    'campaign-setup-scenario',
    {
      mode: 'campaign-scenario',
      campaignScenario: {
        name: score.name,
        selected: 0,
        scenarioName: 'Homecoming',
        scenarioDescription: 'Defend the coast before advancing inland.',
        difficulty: 1,
        chooseDifficulty: false,
        canStart: false,
        scenarios: [
          { id: 0, name: 'Homecoming', available: true },
          { id: 1, name: 'The next chapter', available: false },
        ],
        bonuses: [{ id: 0, description: '14 Pikemen' }],
      },
    },
  ],
  ['campaign-setup-intro', { mode: 'campaign-intro' }],
  ['campaign-setup-loading', { mode: 'campaign-loading' }],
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

async function assertCampaignSetup(page, screen) {
  const panel = page.locator('.campaign-setup')
  await panel.waitFor()
  if (screen === 'campaign-setup-intro') {
    await panel.locator('.campaign-video').waitFor()
    await panel.locator('[data-campaign-continue]').waitFor()
    return
  }
  if (screen === 'campaign-setup-loading') {
    await page.getByRole('progressbar').filter({ visible: true }).waitFor()
    assert.equal(await panel.locator('[data-campaign-start]').count(), 0)
    return
  }
  await panel.getByRole('heading', { name: 'Homecoming' }).waitFor()
  assert.equal(
    await panel.locator('[data-campaign-start]').isDisabled(),
    true,
    'Starting the scenario requires a bonus',
  )
  assert.equal(
    await panel.locator('option[value="1"]').getAttribute('disabled'),
    '',
    'The next chapter remains locked in the native select',
  )
  await panel.locator('[data-campaign-bonus="0"]').waitFor()
}

export async function assertCampaignScreen(page, screen, language) {
  if (screen.startsWith('campaign-setup-')) {
    await assertCampaignSetup(page, screen)
    return
  }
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

export async function assertCampaignClose(page) {
  const close = page.locator('.campaign-setup [data-campaign-back]')
  await close.waitFor()
  const button = await close.boundingBox()
  const kingdomBar = await page.locator('.mobile-top').boundingBox()
  assert(button && kingdomBar, 'Campaign close and kingdom bar are visible')
  assert(
    button.y >= kingdomBar.y + kingdomBar.height - 1,
    'Campaign close clears the kingdom bar',
  )
  assert(
    button.width >= 48 && button.height >= 48,
    'Campaign close is usable by touch',
  )
  await close.tap()
  assert.equal(await page.evaluate(() => calls.at(-1)?.[0]), 0)
  await page.evaluate(() => {
    dispatchEvent(new CustomEvent('goonk-state', { detail: { mode: 'menu' } }))
  })
  await page.locator('.campaign-setup').waitFor({ state: 'detached' })
}
