import assert from 'node:assert/strict'

const ranks = ['basic', 'advanced', 'expert']

export async function testTentResurrection({
  boot,
  combat,
  resolve,
  page,
  close,
}) {
  for (const enabled of [0, 1]) {
    await boot({
      battle: true,
      enemy: 'core:archer',
      enemyAmount: 40,
      defence: 12,
      skills: { 'core:firstAid': 'expert' },
      artifacts: { mach3: 'core:firstAidTent' },
      army: [{ type: 'core:peasant', amount: 175 }],
      choices: [
        [0, 0],
        [32, 0],
        [33, 0],
        [34, enabled],
        [36, 0],
      ],
    })
    const combatPage = page()
    await combatPage.evaluate(() => {
      window.peasantCounts = []
      addEventListener('goonk-state', ({ detail: state }) => {
        if (state?.mode !== 'battle') return
        const peasants = state.battleUnits?.find(
          (unit) => !unit.enemy && unit.key === 'core:peasant',
        )
        if (peasants) window.peasantCounts.push(peasants.count)
      })
    })
    await combat()
    await resolve()
    const counts = await combatPage.evaluate(() => window.peasantCounts)
    assert(
      counts.some((count) => count < 175),
      'The peasants took losses',
    )
    assert.equal(
      counts.some((count, index) => index > 0 && count > counts[index - 1]),
      Boolean(enabled),
      `Peasant counts during combat with option 55 ${enabled ? 'on' : 'off'}: ${counts.filter((count, index) => count !== counts[index - 1]).join(', ')}`,
    )
    console.log(
      `PASS tent resurrection with option 55 ${enabled ? 'on' : 'off'}`,
    )
    await close()
  }
}

export async function testWarMachineSkills({
  boot,
  combat,
  close,
  resolve,
  shootFieldCatapult,
}) {
  const battle = { boot, combat, resolve, shootFieldCatapult }
  const reports = []
  for (const [index, rank] of ranks.entries()) {
    const report = await checkBattle(battle, rank, index + 1)
    console.log(report)
    reports.push(report)
    await close()
  }
  reports.push(await checkBattle(battle, 'expert', 0))
  await close()
  return reports
}

async function checkBattle(
  { boot, combat, resolve, shootFieldCatapult },
  rank,
  catapultCount,
) {
  const enabled = Number(catapultCount > 0)
  const enemyAmount = 65
  await boot({
    battle: true,
    enemy: 'core:archer',
    enemyAmount,
    attack: 8,
    experience: 100000,
    skills: {
      'core:ballistics': rank,
      'core:artillery': rank,
      'core:firstAid': 'expert',
    },
    artifacts: {
      mach1: 'core:ballista',
      mach2: 'core:ammoCart',
      mach3: 'core:firstAidTent',
    },
    army: [{ type: 'core:pikeman', amount: 120 }],
    choices: [
      [0, 0],
      [32, enabled],
      [33, enabled],
      [34, enabled],
    ],
  })

  const opening = await combat()
  const catapult = opening.battleUnits.find(
    (unit) => !unit.enemy && unit.key === 'core:catapult',
  )
  const archers = opening.battleUnits.filter(
    (unit) => unit.enemy && unit.armySlot >= 0,
  )
  const openingArchers = archers.reduce((count, unit) => count + unit.count, 0)
  assert.equal(catapult?.count ?? 0, catapultCount)
  if (catapult) assert.equal(catapult.maximumHealth, 250)
  assert(archers.length > 0)
  if (enabled)
    assert(
      openingArchers < enemyAmount ||
        archers.some((unit) => unit.currentHealth < unit.maximumHealth),
      'Opening artillery damaged the archers',
    )
  else assert.equal(openingArchers, enemyAmount)

  if (catapult) await shootFieldCatapult()
  const { after, result } = await resolve()
  assert(result?.won, 'The fixture hero wins the battle')
  const pikemen = after.armies
    .find((army) => army.id === after.heroId)
    ?.slots.find((unit) => unit?.key === 'core:pikeman')
  assert(pikemen)
  const reportLosses =
    result.sides[0].losses?.find((loss) => loss.id === pikemen.id)?.count ?? 0
  const actualLosses = 120 - pikemen.count
  assert(reportLosses > 0, 'The enemy inflicted losses on the pikemen')
  if (enabled)
    assert(
      actualLosses < reportLosses,
      'The tent revived pikemen after victory',
    )
  else assert.equal(actualLosses, reportLosses)
  return {
    rank,
    catapultCount,
    openingArchers,
    reportLosses,
    actualLosses,
  }
}
