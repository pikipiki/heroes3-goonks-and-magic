import { orderCodes } from '../../src/browser/engine/order-codes.mts'
import assert from 'node:assert/strict'
import type { HenchmanLossScenario } from './wog-battle-cases.types.mts'

export async function testHenchmanLoss({
  boot,
  sheet,
  state,
  command,
  wait,
  startBattle,
  resolve,
  page,
  report,
}: HenchmanLossScenario): Promise<void> {
  await boot({
    companionChoice: 1,
    adventureFixture: 'commander-sanctuary',
    henchmanType: 'core:peasant',
    stackExperience: 300,
  })
  const before = await sheet()
  assert.equal(before.henchman.alive, true)
  assert.equal(before.henchman.stackExperience, 300)
  await command(orderCodes.closeHero)
  await wait(() => {
    if (goonkMobileState === undefined) {
      throw new Error('Missing goonkMobileState')
    }

    return goonkMobileState.mode === 'map'
  })
  await startBattle()
  await wait(() => {
    if (goonkMobileState === undefined) {
      throw new Error('Missing goonkMobileState')
    }

    return goonkMobileState.canUseMagic
  })
  await command(orderCodes.aimSpell, 0)
  await wait(() => {
    if (goonkMobileState === undefined) {
      throw new Error('Missing goonkMobileState')
    }

    return goonkMobileState.mode === 'spellbook'
  })
  await command(orderCodes.selectSpell, 26)
  await wait(() => {
    if (goonkMobileState === undefined) {
      throw new Error('Missing goonkMobileState')
    }

    return (
      goonkMobileState.spellTargeting ||
      goonkMobileState.dialogKind === 'battle-result'
    )
  })
  if ((await state()).spellTargeting) {
    const target = (await state()).battleCells.find((cell) => cell.spellTarget)
    assert(target)
    await command(orderCodes.aimSpell, 3, target.hex)
  }

  await wait(() => {
    if (goonkMobileState === undefined) {
      throw new Error('Missing goonkMobileState')
    }

    return goonkMobileState.dialogKind === 'battle-result'
  })
  assert.equal((await state()).battleResult.won, true)
  await resolve()
  const after = await sheet()
  assert(after.experience > before.experience)
  assert.equal(after.henchman.alive, false)
  assert.equal(after.henchman.experience, before.henchman.experience)
  assert.equal(after.henchman.stackExperience, 0)

  report.scenarios.push({
    victoriousHero: true,
    companionExperience: after.henchman.experience,
    companionStackExperience: after.henchman.stackExperience,
  })
  await page().close()
}
