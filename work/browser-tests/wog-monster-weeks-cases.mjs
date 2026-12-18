import assert from 'node:assert/strict'

async function endDay({ state, command, wait, page }) {
  const day = (await state()).day + 1
  await command(3)
  for (;;) {
    await wait(
      (nextDay) =>
        goonkMobileState.day === nextDay &&
        ((goonkMobileState.mode === 'map' && goonkMobileState.turn) ||
          goonkMobileState.mode === 'dialog'),
      day,
      18000,
    )
    if ((await state()).mode === 'map') return
    await page().evaluate(() => {
      if (goonkMobileState.mode === 'dialog')
        Module._vcmiMobileCommand(1, 0, 0, 0, 0, 0)
    })
  }
}

async function reach(context, day) {
  while ((await context.state()).day < day) await endDay(context)
  return (await context.state()).resources
}

function delta(later, earlier) {
  return later.slice(0, 7).map((quantity, index) => quantity - earlier[index])
}

async function inspectArchangel({ state, command, wait }) {
  const { heroId } = await state()
  await command(41, heroId, 0)
  await wait(() => goonkMobileState.mode === 'creature')
  const { creatureUnit } = await state()
  assert.equal(creatureUnit.key, 'core:archangel')
  await command(43)
  await wait(() => goonkMobileState.mode === 'map' && goonkMobileState.turn)
  return [creatureUnit.health, creatureUnit.damageMin, creatureUnit.damageMax]
}

async function inspectStock({ state, command, wait }) {
  await command(5, 0)
  await wait(() => goonkMobileState.mode === 'town')
  await command(54)
  await wait(() => goonkMobileState.mode === 'fort')
  const stock = (await state()).fortFamilies.find(
    (family) => family.level === 6,
  )?.count
  assert.ok(stock)
  await command(0)
  await wait(() => goonkMobileState.mode === 'town')
  await command(0)
  await wait(() => goonkMobileState.mode === 'map' && goonkMobileState.turn)
  return stock
}

async function runCalendar(context, enabled) {
  const { boot, page, save } = context
  await boot({
    enabled: false,
    adventureFixture: 'monster-weeks',
    adventureSeed: 15,
    artifactLanguage: 'en',
    adventureChoices: [
      [0, 0],
      [10, 0],
      [69, enabled],
    ],
  })
  const day13 = await reach(context, 13)
  const day14 = await reach(context, 14)
  const before = delta(day14, day13)
  const day15 = await reach(context, 15)
  const resourceWeek = delta(day15, day14)
  if (enabled) {
    const checkpoint = await save()
    await page().close()
    await boot({ save: checkpoint, enabled: false, artifactLanguage: 'en' })
    assert.deepEqual((await context.state()).resources, day15)
  }
  const day16 = await reach(context, 16)
  const sameWeek = delta(day16, day15)
  const day21 = await reach(context, 21)
  const beforeStats = await inspectArchangel(context)
  const beforeStock = await inspectStock(context)
  const day22 = await reach(context, 22)
  const armyWeekStats = await inspectArchangel(context)
  const armyWeekStock = await inspectStock(context)
  const after = delta(day22, day21)
  await page().close()
  assert.deepEqual(sameWeek, resourceWeek)
  assert.deepEqual(after, before)
  return {
    before,
    resourceWeek,
    beforeStats,
    armyWeekStats,
    beforeStock,
    armyWeekStock,
  }
}

export async function testMonsterWeeks(context) {
  const vanilla = await runCalendar(context, 0)
  assert.deepEqual(vanilla.resourceWeek, vanilla.before)
  const enhanced = await runCalendar(context, 1)
  const increased = delta(enhanced.resourceWeek, enhanced.before)
  const extra = increased.filter((quantity) => quantity > 0)
  assert.equal(extra.length, 1, JSON.stringify(increased))
  assert.equal(extra[0], [2, 1, 2, 1, 1, 1, 1000][increased.indexOf(extra[0])])
  assert.deepEqual(enhanced.before, vanilla.before)
  assert.deepEqual(vanilla.armyWeekStats, vanilla.beforeStats)
  assert.deepEqual(enhanced.beforeStats, vanilla.beforeStats)
  assert.deepEqual(
    enhanced.armyWeekStats,
    enhanced.beforeStats.map(
      (value) => value + Math.max(1, Math.floor(value / 3)),
    ),
  )
  assert.equal(
    enhanced.armyWeekStock - enhanced.beforeStock,
    vanilla.armyWeekStock - vanilla.beforeStock + 1,
  )
  context.report.scenarios.push({
    monsterWeeks: 'resource rotation and reload',
    vanilla,
    enhanced,
  })
}
