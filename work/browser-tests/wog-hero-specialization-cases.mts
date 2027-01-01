import { orderCodes } from '../../src/browser/engine/order-codes.mts'
import assert from 'node:assert/strict'
import type {
  SpecializationScenario,
  SpecializationObservation,
} from './wog-battle-cases.types.mts'

async function fight({
  approachEnemy,
  command,
  wait,
}: SpecializationScenario): Promise<void> {
  await approachEnemy()
  await wait(() => {
    if (goonkMobileState === undefined) {
      throw new Error('Missing goonkMobileState')
    }

    return goonkMobileState.mode === 'battle'
  })
  await command(orderCodes.endBattleOpening)
  await wait(() => {
    if (goonkMobileState === undefined) {
      throw new Error('Missing goonkMobileState')
    }

    return goonkMobileState.canAct && goonkMobileState.battleUnits?.length
  })
}

async function observe(
  context: SpecializationScenario,
  fixture: string,
  enabled: number,
): Promise<SpecializationObservation> {
  const { boot, page, state } = context
  await boot({
    enabled: false,
    adventureFixture: fixture,
    enemyHero: true,
    artifactLanguage: 'en',
    adventureSeed: 15,
    adventureChoices: [
      [0, fixture === 'specialization-commander' ? 1 : 0],
      [70, enabled],
    ],
  })
  await fight(context)
  const { battleUnits, heroMana } = await state()
  const archer = battleUnits.find(
    (unit) => !unit.enemy && unit.key === 'core:archer',
  )
  const pikeman = battleUnits.find(
    (unit) => !unit.enemy && unit.key === 'core:pikeman',
  )
  assert.ok(archer && pikeman)
  const commander = battleUnits.find(
    (unit) => !unit.enemy && unit.armySlot === -2,
  )
  const elf = battleUnits.find(
    (unit) => !unit.enemy && unit.key === 'core:woodElf',
  )
  const observation = {
    flying: archer.nativeFlags.flying,
    pikemanFlying: pikeman.nativeFlags.flying,
    precision: archer.spellEffects?.find((effect) => effect.id === 44) ?? null,
    mana: heroMana,
    commanderFlying: commander?.nativeFlags.flying ?? null,
    elf: elf ? { damage: elf.damageMin, health: elf.maximumHealth } : null,
  }
  await page().close()

  return observation
}

export async function testHeroSpecializations(
  context: SpecializationScenario,
): Promise<void> {
  const control = await observe(context, 'specialization-archery', 0)
  const archery = await observe(context, 'specialization-archery', 1)
  assert.equal(control.precision, null)
  assert.ok(archery.precision)
  assert.equal(archery.mana, control.mana - 12)

  const eagleEye = await observe(context, 'specialization-eagle-eye', 1)
  assert.equal(eagleEye.precision, null)
  assert.equal(eagleEye.mana, control.mana - 12)
  assert.equal(control.flying, false)
  assert.equal(eagleEye.flying, false)
  assert.equal(control.pikemanFlying, false)
  assert.equal(eagleEye.pikemanFlying, true)

  const mysticism = await observe(context, 'specialization-mysticism', 1)
  assert.equal(mysticism.precision, null)
  assert.equal(mysticism.mana, control.mana)

  const commanderControl = await observe(context, 'specialization-commander', 0)
  const commander = await observe(context, 'specialization-commander', 1)
  assert.equal(commanderControl.commanderFlying, false)
  assert.equal(commander.commanderFlying, true)

  const creatureControl = await observe(context, 'specialization-creature', 0)
  const creature = await observe(context, 'specialization-creature', 1)
  assert.ok(creature.elf && creatureControl.elf)
  assert.equal(creature.elf.damage - creatureControl.elf.damage, 4)
  assert.ok(creature.elf.health > creatureControl.elf.health)
  context.report.scenarios.push({
    heroSpecializations: {
      control,
      archery,
      eagleEye,
      mysticism,
      commanderControl,
      commander,
      creatureControl,
      creature,
    },
  })
}
