import { orderCodes } from '../../src/browser/engine/order-codes.mts'
import assert from 'node:assert/strict'
import type {
  SpellProjection,
  CompanionTurn,
  CompanionSpellScenario,
  CompanionFrame,
} from './wog-spell-cases.types.mts'

declare const goonkMobileState: SpellProjection

export async function testHenchmanSpellDamage({
  boot,
  state,
  command,
  wait,
  startBattle,
  page,
  report,
}: CompanionSpellScenario): Promise<void> {
  const amounts: number[] = []
  for (const bonus of [0, 7]) {
    await boot({
      adventureFixture: 'henchman-spell-damage',
      spellDamageFixture: true,
      companionChoice: 1,
      henchmanType: 'core:peasant',
      enemyType: 'core:goblin',
      enemyCount: 1,
      settings: { bonusSpellDmgPerPwr: bonus },
      artifactLanguage: 'en',
    })
    await startBattle()
    const opening = await companionTurn({ state, command, wait })
    const victim = opening.battleUnits.find(
      (unit) => unit.enemy && unit.key === 'core:goblin',
    )
    assert(victim)
    await command(orderCodes.aimSpell, 1)
    await wait(
      () =>
        goonkMobileState.creatureSpellTargeting &&
        goonkMobileState.selectedSpellId === 15,
    )
    if (victim.occupied[0] === undefined) {
      throw new Error('Missing victim position')
    }

    await command(orderCodes.aimSpell, 3, victim.occupied[0])
    await wait(
      (previousHealth) =>
        goonkMobileState.battleUnits?.some(
          (unit) =>
            unit.enemy &&
            unit.key === 'core:goblin' &&
            unit.currentHealth < previousHealth,
        ),
      victim.currentHealth,
    )
    const injured = (await state()).battleUnits.find(
      (unit) => unit.stackId === victim.stackId,
    )
    if (injured === undefined) {
      throw new Error('Missing injured unit')
    }

    amounts.push(victim.currentHealth - injured.currentHealth)
    await page().close()
  }

  if (amounts[0] === undefined || amounts[1] === undefined) {
    throw new Error('Missing damage readings')
  }

  assert(amounts[0] > 0)
  assert.equal(amounts[1] - amounts[0], 49)
  report.scenarios.push({
    heroSpellPower: 8,
    damageWithoutBonus: amounts[0],
    damageWithBonus: amounts[1],
  })
}

async function companionTurn({
  state,
  command,
  wait,
}: CompanionTurn): Promise<CompanionFrame> {
  for (let turn = 0; turn < 8; turn++) {
    await wait(() => goonkMobileState.canAct && goonkMobileState.activeUnit)
    const battle = await state()
    const active = battle.activeUnit
    const companion = battle.battleUnits.find(
      (unit) => !unit.enemy && unit.armySlot === -6,
    )
    if (active.stackId === companion?.stackId) return battle

    await command(orderCodes.defendInBattle, active.stackId, battle.round)
    await wait(
      ([stackId, round]) =>
        !goonkMobileState.canAct ||
        goonkMobileState.activeUnit?.stackId !== stackId ||
        goonkMobileState.round !== round,
      [active.stackId, battle.round],
    )
  }

  assert.fail('The companion did not get a turn')
}
