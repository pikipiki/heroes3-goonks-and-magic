import { tavernButtons } from './tavern-actions.mts'
import assert from 'node:assert/strict'
import { revealNativeAction } from './native-ui-actions.mjs'
import { advanceDay, waitForMap } from './wog-four-lots-turns.mjs'
import type { Page } from 'playwright-core'
import type {
  FourLotsCommand,
  GuildObservation,
} from './wog-four-lots.types.mts'

async function observePlayers(
  page: Page,
  command: FourLotsCommand,
): Promise<GuildObservation> {
  await command(page, 5, 0)
  await page.waitForFunction(() => {
    if (goonkMobileState === undefined) {
      throw new Error('Missing goonkMobileState')
    }

    return goonkMobileState.mode === 'town'
  })
  await (await revealNativeAction(page, '[data-ui=recruit-heroes]')).tap()
  await page.waitForFunction(() => {
    if (goonkMobileState === undefined) {
      throw new Error('Missing goonkMobileState')
    }

    return goonkMobileState.dialogKind === 'tavern'
  })
  await tavernButtons(page).thievesGuild.tap()
  await page.waitForFunction(() => {
    if (goonkMobileState === undefined) {
      throw new Error('Missing goonkMobileState')
    }

    return goonkMobileState.dialogKind === 'thieves-guild'
  })
  const observation = await page.evaluate(() => {
    if (goonkMobileState === undefined) {
      throw new Error('Missing goonkMobileState')
    }

    if (goonkMobileState.thievesGuild === undefined) {
      throw new Error('Missing goonkMobileState.thievesGuild')
    }

    const { players, rows } = goonkMobileState.thievesGuild
    if (players === undefined) {
      throw new Error('Missing players')
    }

    if (rows === undefined) {
      throw new Error('Missing rows')
    }

    return {
      gold: rows.find(({ label }) => label === 'Gold')?.ranks,
      materials: rows.find(({ label }) => label === 'Wood and ore')?.ranks,
      rare: rows.find(({ label }) => label === 'Rare resources')?.ranks,
      blue: players.find(({ color }) => color === 1),
      tan: players.find(({ color }) => color === 2),
    }
  })
  await command(page, 1)
  await page.waitForFunction(() => {
    if (goonkMobileState === undefined) {
      throw new Error('Missing goonkMobileState')
    }

    return goonkMobileState.dialogKind === 'tavern'
  })
  await command(page, 0)
  await page.waitForFunction(() => {
    if (goonkMobileState === undefined) {
      throw new Error('Missing goonkMobileState')
    }

    return goonkMobileState.mode === 'town'
  })
  await command(page, 0)
  await waitForMap(page)

  return observation
}

export async function verifyTeamAi(
  page: Page,
  command: FourLotsCommand,
): Promise<void> {
  const before = await observePlayers(page, command)
  if (before.blue === undefined) {
    throw new Error('Missing before.blue')
  }

  if (before.tan === undefined) {
    throw new Error('Missing before.tan')
  }

  if (before.blue.primarySkills === undefined) {
    throw new Error('Missing before.blue.primarySkills')
  }

  assert.equal(before.blue.hero, 'Christian')
  assert.equal(before.tan.hero, 'Orrin')
  assert.equal(before.blue.primarySkills.length, 4)
  for (const ranking of [before.gold, before.rare]) {
    if (ranking === undefined) {
      throw new Error('Missing ranking')
    }

    assert.equal(
      ranking[1],
      ranking[2],
      'Both AI colors start with equal resources',
    )
  }

  await advanceDay(page, command, 2)
  const transfer = await observePlayers(page, command)
  for (const ranking of [transfer.gold, transfer.materials, transfer.rare]) {
    if (ranking === undefined) {
      throw new Error('Missing ranking')
    }

    if (ranking[1] === undefined) {
      throw new Error('Missing ranking[1]')
    }

    if (ranking[2] === undefined) {
      throw new Error('Missing ranking[2]')
    }

    assert.ok(
      ranking[1] < ranking[2],
      'Blue receives the resources passed back by Tan',
    )
  }

  await advanceDay(page, command, 3)
  const after = await observePlayers(page, command)
  if (after.blue === undefined) {
    throw new Error('Missing after.blue')
  }

  if (after.tan === undefined) {
    throw new Error('Missing after.tan')
  }

  if (after.blue.primarySkills === undefined) {
    throw new Error('Missing after.blue.primarySkills')
  }

  assert.equal(after.blue.hero, before.blue.hero)
  assert.equal(after.tan.hero, before.tan.hero)
  assert.deepEqual(after.tan.primarySkills, before.tan.primarySkills)
  const differences = after.blue.primarySkills.map((value, index) => {
    if (before.blue === undefined) {
      throw new Error('Missing before.blue')
    }

    if (before.blue.primarySkills === undefined) {
      throw new Error('Missing before.blue.primarySkills')
    }

    if (before.blue.primarySkills[index] === undefined) {
      throw new Error('Missing before.blue.primarySkills[index]')
    }

    return value - before.blue.primarySkills[index]
  })
  assert.ok(differences.every((value) => value >= 0))
  assert.equal(
    differences.reduce((sum, value) => sum + value, 0),
    2,
    'The AI levels once and receives its guaranteed additional primary point',
  )
}
