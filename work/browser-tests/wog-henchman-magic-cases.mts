import { orderCodes } from '../../src/browser/engine/order-codes.mts'
import assert from 'node:assert/strict'
import type { MagicScenario } from './wog-scenario-cases.types.mts'

export async function testHenchmanExtraCasts({
  boot,
  sheet,
  state,
  startBattle,
  command,
  wait,
  page,
  report,
}: MagicScenario): Promise<void> {
  for (const knowledgePerCast of [0, 3]) {
    await boot({
      companionChoice: 1,
      henchmanType: 'core:archangel',
      settings: { moreSpellEveryXKnl: knowledgePerCast },
    })
    const hero = await sheet()
    assert.equal(hero.henchman.unit.key, 'core:archangel')
    await command(orderCodes.closeHero)
    await wait(() => {
      if (goonkMobileState === undefined) {
        throw new Error('Missing goonkMobileState')
      }

      return goonkMobileState.mode === 'map'
    })
    await startBattle()
    const { battleUnits } = await state()
    const companion = battleUnits.find((unit) => unit.armySlot === -6)
    const regular = battleUnits.find(
      (unit) =>
        !unit.enemy && unit.armySlot >= 0 && unit.key === 'core:archangel',
    )
    assert(companion && regular)
    const expected = knowledgePerCast === 0 ? 0 : 3
    assert.equal(companion.remainingCasts, regular.remainingCasts + expected)
    report.scenarios.push({
      knowledgePerCast,
      knowledge: 10,
      companionCasts: companion.remainingCasts,
      regularCasts: regular.remainingCasts,
    })
    await page().close()
  }
}
