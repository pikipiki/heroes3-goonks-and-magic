import assert from 'node:assert/strict'

export async function testHenchmanSpellDamage({
  boot,
  state,
  command,
  wait,
  startBattle,
  page,
  report,
}) {
  const amounts = []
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
    await command(14, 1)
    await wait(
      () =>
        goonkMobileState.creatureSpellTargeting &&
        goonkMobileState.selectedSpellId === 15,
    )
    await command(14, 3, victim.occupied[0])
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
    amounts.push(victim.currentHealth - injured.currentHealth)
    await page().close()
  }
  assert(amounts[0] > 0)
  assert.equal(amounts[1] - amounts[0], 49)
  report.scenarios.push({
    heroSpellPower: 8,
    damageWithoutBonus: amounts[0],
    damageWithBonus: amounts[1],
  })
}

async function companionTurn({ state, command, wait }) {
  for (let turn = 0; turn < 8; turn++) {
    await wait(() => goonkMobileState.canAct && goonkMobileState.activeUnit)
    const battle = await state()
    const active = battle.activeUnit
    const companion = battle.battleUnits.find(
      (unit) => !unit.enemy && unit.armySlot === -6,
    )
    if (active.stackId === companion?.stackId) return battle
    await command(13, active.stackId, battle.round)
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
