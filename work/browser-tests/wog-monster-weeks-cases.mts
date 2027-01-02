import { orderCodes } from '../../src/browser/engine/order-codes.mts'
import assert from 'node:assert/strict'

import type { AdventureResources } from './wog-adventure.types.mts'
import type {
  CalendarFrame,
  CalendarResult,
  CalendarScenario,
} from './wog-monster-weeks-cases.types.mts'

declare const goonkMobileState: CalendarFrame

async function endDay({
  state,
  command,
  wait,
  page,
}: CalendarScenario): Promise<void> {
  const day = (await state()).day + 1
  await command(orderCodes.endTurn)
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

    await page().evaluate((confirmOrder) => {
      const frame = globalThis.goonkMobileState
      if (frame === undefined) {
        throw new Error('Missing game state')
      }

      if (frame.mode === 'dialog') {
        const engine = globalThis.Module
        if (engine?._vcmiMobileCommand === undefined) {
          throw new Error('Missing engine command')
        }

        engine._vcmiMobileCommand(confirmOrder, 0, 0, 0, 0, 0)
      }
    }, orderCodes.confirm)
  }
}

async function reach(
  context: CalendarScenario,
  day: number,
): Promise<AdventureResources> {
  while ((await context.state()).day < day) await endDay(context)

  return (await context.state()).resources
}

function delta(later: readonly number[], earlier: readonly number[]): number[] {
  return later.slice(0, 7).map((quantity, index) => {
    if (earlier[index] === undefined) {
      throw new Error('Missing resource')
    }

    return quantity - earlier[index]
  })
}

async function inspectArchangel({
  state,
  command,
  wait,
}: CalendarScenario): Promise<number[]> {
  const { heroId } = await state()
  await command(orderCodes.inspectTroop, heroId, 0)
  await wait(() => goonkMobileState.mode === 'creature')
  const { creatureUnit } = await state()
  assert.equal(creatureUnit.key, 'core:archangel')
  await command(orderCodes.closeCreature)
  await wait(() => goonkMobileState.mode === 'map' && goonkMobileState.turn)

  return [creatureUnit.health, creatureUnit.damageMin, creatureUnit.damageMax]
}

async function inspectStock({
  state,
  command,
  wait,
}: CalendarScenario): Promise<number> {
  await command(orderCodes.openTown, 0)
  await wait(() => goonkMobileState.mode === 'town')
  await command(orderCodes.openFort)
  await wait(() => goonkMobileState.mode === 'fort')
  const stock = (await state()).fortFamilies.find(
    (family) => family.level === 6,
  )?.count
  assert.ok(stock)
  await command(orderCodes.cancel)
  await wait(() => goonkMobileState.mode === 'town')
  await command(orderCodes.cancel)
  await wait(() => goonkMobileState.mode === 'map' && goonkMobileState.turn)

  return stock
}

async function runCalendar(
  context: CalendarScenario,
  enabled: number,
): Promise<CalendarResult> {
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

export async function testMonsterWeeks(
  context: CalendarScenario,
): Promise<void> {
  const vanilla = await runCalendar(context, 0)
  assert.deepEqual(vanilla.resourceWeek, vanilla.before)
  const enhanced = await runCalendar(context, 1)
  const increased = delta(enhanced.resourceWeek, enhanced.before)
  const extra = increased.filter((quantity) => quantity > 0)
  assert.equal(extra.length, 1, JSON.stringify(increased))
  if (extra[0] === undefined) {
    throw new Error('Missing increase')
  }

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

export async function testMonsterWeekExtras(
  context: CalendarScenario,
): Promise<void> {
  const { boot, page, report, save, state } = context
  await boot({
    enabled: false,
    adventureFixture: 'monster-week-extras',
    adventureSeed: 15,
    artifactLanguage: 'en',
    adventureChoices: [
      [0, 0],
      [65, 1],
      [69, 1],
      [74, 1],
      [75, 1],
    ],
  })
  await reach(context, 2)
  const { monsterWeekDetails: prediction } = await state()
  const forecast = prediction.match(/Next week will favor (.+)\./)?.[1]
  assert.ok(forecast, prediction)
  const checkpoint = await save()
  await page().close()
  await boot({ save: checkpoint, artifactLanguage: 'en' })
  assert.equal((await state()).monsterWeekDetails, prediction)
  await reach(context, 8)
  const { monsterWeekDetails: nextWeek } = await state()
  assert(nextWeek.includes(forecast))
  const warriors = await save()
  assert(Buffer.from(warriors).includes(Buffer.from('wandering')))
  await reach(context, 15)
  assert.match((await state()).monsterWeekDetails, /Resource week/)
  report.scenarios.push({ prediction, nextWeek, savedWanderingGroups: true })
  await page().close()
}
