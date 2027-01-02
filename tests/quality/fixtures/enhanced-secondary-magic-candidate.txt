import { orderCodes } from '../../src/browser/engine/order-codes.mts'
import assert from 'node:assert/strict'

import type {
  MagicScenario,
  MagicFrame,
  BlessResult,
} from './wog-secondary-cases.types.mts'

declare const goonkMobileState: MagicFrame

async function fight({
  approachEnemy,
  command,
  wait,
}: MagicScenario): Promise<void> {
  await approachEnemy()
  await wait(() => goonkMobileState.mode === 'battle')
  await command(orderCodes.endBattleOpening)
  await wait(
    () => goonkMobileState.canAct && goonkMobileState.battleUnits?.length,
  )
}

async function pickSpell(
  { command, page, wait }: MagicScenario,
  spell: number,
): Promise<void> {
  await command(orderCodes.aimSpell, 0)
  await wait(() => goonkMobileState.mode === 'spellbook')
  await page().locator(`[data-spell="${spell}"]`).tap()
  await page().locator('[data-cast-spell]').tap()
  await wait((spellId) => goonkMobileState.selectedSpellId === spellId, spell)
}

async function testResistance(context: MagicScenario): Promise<void> {
  const { boot, page, state, report } = context
  const trials = []
  for (const [orb, active] of [
    [false, 0],
    [false, 1],
    [true, 1],
  ] satisfies [boolean, number][]) {
    await boot({
      enabled: false,
      adventureFixture: orb ? 'enhanced-resistance-orb' : 'enhanced-resistance',
      enemyHero: true,
      artifactLanguage: 'en',
      adventureSeed: 15,
      adventureChoices: [
        [0, 0],
        [66, active],
      ],
    })
    await fight(context)
    const target = (await state()).battleUnits.find(
      (unit) => unit.enemy && unit.key === 'core:dwarf',
    )
    assert(target)
    const resistanceWithoutOrb = active ? 100 : 70
    assert.equal(target.magicResistance, orb ? 0 : resistanceWithoutOrb)
    await pickSpell(context, 15)
    const tile = (await state()).battleCells.find(
      (cell) => cell.hex === target.occupied[0],
    )
    if (tile === undefined) {
      throw new Error('Missing target cell')
    }

    assert.equal(Boolean(tile.spellTarget), Boolean(!active || orb))
    trials.push({
      orb,
      enabled: Boolean(active),
      targetable: Boolean(tile.spellTarget),
    })
    await page().close()
  }

  report.scenarios.push({ resistance: 'expert', trials })
}

async function castBless(
  context: MagicScenario,
  active: number,
  adventureSeed: number,
): Promise<BlessResult> {
  const { boot, command, page, state, wait } = context
  await boot({
    enabled: false,
    adventureFixture: 'enhanced-eagle-eye',
    enemyHero: true,
    artifactLanguage: 'en',
    adventureSeed,
    adventureChoices: [
      [0, 0],
      [67, active],
    ],
  })
  await fight(context)
  const before = await state()
  const target = before.battleUnits.find(
    (unit) => !unit.enemy && unit.key === 'core:archangel',
  )
  assert(target)
  await pickSpell(context, 41)
  await command(orderCodes.aimSpell, 3, target.occupied[0])
  await wait(
    (mana) =>
      goonkMobileState.heroMana < mana && !goonkMobileState.spellTargeting,
    before.heroMana,
  )
  const after = await state()
  const buffed = after.battleUnits.find(
    (unit) => unit.stackId === target.stackId,
  )
  if (buffed === undefined) {
    throw new Error('Missing spell target')
  }

  const figure = {
    spent: before.heroMana - after.heroMana,
    blessed: Boolean(buffed.spellEffects?.some((effect) => effect.id === 41)),
    castLimitReached: after.heroSpellCastLimitReached,
  }
  await page().close()

  return figure
}

async function testEagleEye(context: MagicScenario): Promise<void> {
  for (let seed = 15; seed < 21; seed++) {
    const enchanted = await castBless(context, 1, seed)
    if (enchanted.blessed) continue

    const ordinary = await castBless(context, 0, seed)
    assert(ordinary.blessed)
    assert.equal(enchanted.spent, ordinary.spent)
    assert(enchanted.spent > 0)
    assert.equal(enchanted.castLimitReached, true)
    context.report.scenarios.push({
      eagleEye: 'expert with three artifacts',
      seed,
      enchanted,
      ordinary,
    })

    return
  }

  assert.fail('Eagle Eye never countered Bless with the fixed seeds')
}

async function castBloodlust(
  context: MagicScenario,
  enabled: number,
  adventureSeed: number,
): Promise<boolean> {
  const { boot, command, page, state, wait } = context
  await boot({
    enabled: false,
    adventureFixture: 'enhanced-eagle-eye-creature',
    enemyHero: true,
    artifactLanguage: 'en',
    adventureSeed,
    adventureChoices: [
      [0, 0],
      [67, enabled],
    ],
  })
  await fight(context)
  let battle = await state()
  if (battle.activeUnit.key !== 'core:ogreMage') {
    await command(
      orderCodes.defendInBattle,
      battle.activeUnit.stackId,
      battle.round,
    )
    await wait(
      () =>
        goonkMobileState.canAct &&
        goonkMobileState.activeUnit?.key === 'core:ogreMage',
      null,
      12000,
    )
    battle = await state()
  }

  const caster = battle.battleUnits.find(
    (unit) => unit.stackId === battle.activeUnit.stackId,
  )
  const target = battle.battleUnits.find(
    (unit) => !unit.enemy && unit.key === 'core:pikeman',
  )
  assert(caster && target)
  assert.equal(caster.remainingCasts, 3)
  await command(orderCodes.aimSpell, 1)
  await wait(() => goonkMobileState.creatureSpellTargeting)
  await command(orderCodes.aimSpell, 3, target.occupied[0])
  await wait(
    (casterId) =>
      goonkMobileState.battleUnits?.find((unit) => unit.stackId === casterId)
        ?.remainingCasts === 2,
    caster.stackId,
    12000,
  )
  const buffed = (await state()).battleUnits.find(
    (unit) => unit.stackId === target.stackId,
  )
  await page().close()
  if (buffed === undefined) {
    throw new Error('Missing creature spell target')
  }

  return Boolean(buffed.spellEffects?.some((effect) => effect.id === 43))
}

async function testCreatureCounter(context: MagicScenario): Promise<void> {
  for (let seed = 15; seed < 21; seed++) {
    if (await castBloodlust(context, 1, seed)) continue

    assert.equal(await castBloodlust(context, 0, seed), true)
    context.report.scenarios.push({
      eagleEye: 'creature spell',
      seed,
      chargesSpent: 1,
      countered: 'Bloodlust',
    })

    return
  }

  assert.fail('Eagle Eye never countered Bloodlust with the fixed seeds')
}

export async function testEnhancedSecondaryMagic(
  context: MagicScenario,
  creatureOnly: boolean,
): Promise<void> {
  if (creatureOnly) return testCreatureCounter(context)

  await testEagleEye(context)
  await testResistance(context)
  await testCreatureCounter(context)
}
