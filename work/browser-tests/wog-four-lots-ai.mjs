import { tavernButtons } from './tavern-actions.mts'
import assert from 'node:assert/strict'
import { revealNativeAction } from './native-ui-actions.mjs'
import { advanceDay, waitForMap } from './wog-four-lots-turns.mjs'

async function observePlayers(page, command) {
  await command(page, 5, 0)
  await page.waitForFunction(() => goonkMobileState.mode === 'town')
  await (await revealNativeAction(page, '[data-ui=recruit-heroes]')).tap()
  await page.waitForFunction(() => goonkMobileState.dialogKind === 'tavern')
  await tavernButtons(page).thievesGuild.tap()
  await page.waitForFunction(
    () => goonkMobileState.dialogKind === 'thieves-guild',
  )
  const observation = await page.evaluate(() => {
    const { players, rows } = goonkMobileState.thievesGuild
    return {
      gold: rows.find(({ label }) => label === 'Gold')?.ranks,
      materials: rows.find(({ label }) => label === 'Wood and ore')?.ranks,
      rare: rows.find(({ label }) => label === 'Rare resources')?.ranks,
      blue: players.find(({ color }) => color === 1),
      tan: players.find(({ color }) => color === 2),
    }
  })
  await command(page, 1)
  await page.waitForFunction(() => goonkMobileState.dialogKind === 'tavern')
  await command(page, 0)
  await page.waitForFunction(() => goonkMobileState.mode === 'town')
  await command(page, 0)
  await waitForMap(page)
  return observation
}

export async function verifyTeamAi(page, command) {
  const before = await observePlayers(page, command)
  assert.equal(before.blue.hero, 'Christian')
  assert.equal(before.tan.hero, 'Orrin')
  assert.equal(before.blue.primarySkills.length, 4)
  for (const ranking of [before.gold, before.rare])
    assert.equal(
      ranking[1],
      ranking[2],
      'Both AI colors start with equal resources',
    )

  await advanceDay(page, command, 2)
  const transfer = await observePlayers(page, command)
  for (const ranking of [transfer.gold, transfer.materials, transfer.rare])
    assert.ok(
      ranking[1] < ranking[2],
      'Blue receives the resources passed back by Tan',
    )
  await advanceDay(page, command, 3)
  const after = await observePlayers(page, command)
  assert.equal(after.blue.hero, before.blue.hero)
  assert.equal(after.tan.hero, before.tan.hero)
  assert.deepEqual(after.tan.primarySkills, before.tan.primarySkills)
  const differences = after.blue.primarySkills.map(
    (value, index) => value - before.blue.primarySkills[index],
  )
  assert.ok(differences.every((value) => value >= 0))
  assert.equal(
    differences.reduce((sum, value) => sum + value, 0),
    2,
    'The AI levels once and receives its guaranteed additional primary point',
  )
}
