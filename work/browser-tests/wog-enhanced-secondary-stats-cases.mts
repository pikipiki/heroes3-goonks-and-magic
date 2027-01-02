import { orderCodes } from '../../src/browser/engine/order-codes.mts'
import assert from 'node:assert/strict'

import type {
  AbilityScenario,
  SecondaryFrame,
  SecondaryUnit,
  SkillSheet,
} from './wog-secondary-cases.types.mts'

declare const goonkMobileState: SecondaryFrame

function totalHealth(unit: SecondaryUnit): number {
  return (unit.count - 1) * unit.maximumHealth + unit.currentHealth
}

async function inspectHero({
  command,
  state,
  wait,
}: AbilityScenario): Promise<SkillSheet> {
  await command(orderCodes.openHero)
  await wait(() => goonkMobileState.mode === 'hero')
  const hero = (await state()).heroWindow
  await command(orderCodes.closeHero)
  await wait(() => goonkMobileState.mode === 'map')

  return hero
}

async function startCombat({
  approachEnemy,
  command,
  wait,
}: AbilityScenario): Promise<void> {
  await approachEnemy()
  await wait(() => goonkMobileState.mode === 'battle')
  await command(orderCodes.endBattleOpening)
}

async function testSorcery(context: AbilityScenario): Promise<void> {
  const { boot, state, command, wait, page, report } = context
  const damage = []
  for (const active of [-1, 0, 1]) {
    await boot({
      enabled: false,
      adventureFixture:
        active < 0 ? 'enhanced-sorcery-control' : 'enhanced-sorcery',
      enemyHero: true,
      artifactLanguage: 'en',
      adventureChoices: [
        [0, 0],
        [57, active],
      ],
    })
    const hero = await inspectHero(context)
    const skill = hero.skills.find((entry) => entry.name === 'Sorcery')
    if (active >= 0) assert(skill)

    if (active === 1) {
      if (skill === undefined) {
        throw new Error('Missing skill')
      }

      assert.match(skill.description, /30 ?%/)
    }

    await startCombat(context)
    await wait(() => goonkMobileState.canAct)
    const target = (await state()).battleUnits.find((unit) => unit.enemy)
    if (target === undefined) {
      throw new Error('Missing target')
    }

    assert.equal(target.key, 'core:goblin')
    await command(orderCodes.aimSpell, 0)
    await wait(() => goonkMobileState.mode === 'spellbook')
    await page().locator('[data-spell="15"]').tap()
    await page().locator('[data-cast-spell]').tap()
    await wait(() => goonkMobileState.selectedSpellId === 15)
    if (target.occupied[0] === undefined) {
      throw new Error('Missing target.occupied[0]')
    }

    await command(orderCodes.aimSpell, 3, target.occupied[0])
    await wait(
      ([stackId, amount]) =>
        goonkMobileState.battleUnits?.some(
          (unit) =>
            unit.stackId === stackId &&
            (unit.count - 1) * unit.maximumHealth + unit.currentHealth < amount,
        ),
      [target.stackId, totalHealth(target)],
    )
    const remaining = (await state()).battleUnits.find(
      (unit) => unit.stackId === target.stackId,
    )
    if (remaining === undefined) {
      throw new Error('Missing remaining')
    }

    damage.push(totalHealth(target) - totalHealth(remaining))
    await page().close()
  }

  const [unmodified, normalDamage, enhancedDamage] = damage
  if (unmodified === undefined) {
    throw new Error('Missing unmodified')
  }

  assert(unmodified > 0)
  assert.equal(normalDamage, Math.floor((unmodified * 115) / 100))
  assert.equal(enhancedDamage, Math.floor((unmodified * 130) / 100))
  report.scenarios.push({
    sorcery: 'expert',
    unmodified,
    normalDamage,
    enhancedDamage,
  })
}

async function testArmorer(context: AbilityScenario): Promise<void> {
  const { boot, state, wait, page, report } = context
  const damage = []
  for (const active of [0, 1]) {
    await boot({
      enabled: false,
      adventureFixture: 'enhanced-armorer',
      enemyHero: true,
      artifactLanguage: 'en',
      adventureChoices: [
        [0, 0],
        [58, active],
      ],
    })
    const hero = await inspectHero(context)
    const skill = hero.skills.find((entry) => entry.name === 'Armorer')
    assert(skill)
    if (active) assert.match(skill.description, /20 ?%/)

    await startCombat(context)
    await wait(
      () =>
        goonkMobileState.canAct &&
        goonkMobileState.battleUnits?.some(
          (unit) => unit.key === 'core:pikeman' && unit.count < 100,
        ),
      null,
      12000,
    )
    const pikemen = (await state()).battleUnits.find(
      (unit) => unit.key === 'core:pikeman',
    )
    if (pikemen === undefined) {
      throw new Error('Missing pikemen')
    }

    damage.push(100 * pikemen.maximumHealth - totalHealth(pikemen))
    await page().close()
  }

  if (damage[0] === undefined) {
    throw new Error('Missing damage[0]')
  }

  if (damage[1] === undefined) {
    throw new Error('Missing damage[1]')
  }

  assert(damage[0] > damage[1])
  assert(
    Math.abs(damage[1] - (damage[0] * 80) / 85) <= 1,
    JSON.stringify(damage),
  )
  report.scenarios.push({
    armorer: 'expert',
    normalDamage: damage[0],
    enhancedDamage: damage[1],
  })
}

async function testLearning(context: AbilityScenario): Promise<void> {
  const { boot, command, wait, page, report } = context
  for (const active of [0, 1]) {
    await boot({
      enabled: false,
      adventureFixture: 'enhanced-learning',
      artifactLanguage: 'en',
      adventureChoices: [
        [0, 0],
        [59, active],
      ],
    })
    const first = await inspectHero(context)
    assert.equal(first.experience, 0)
    if (active) {
      const skill = first.skills.find((entry) => entry.name === 'Learning')
      if (skill === undefined) {
        throw new Error('Missing skill')
      }

      assert.match(skill.description, /200 extra experience/)
    }

    await command(orderCodes.endTurn)
    await wait(
      () =>
        goonkMobileState.mode === 'map' &&
        goonkMobileState.turn &&
        goonkMobileState.day === 2,
    )
    const second = await inspectHero(context)
    assert.equal(second.experience, active ? 200 : 0)
    report.scenarios.push({
      learning: 'advanced',
      enabled: Boolean(active),
      firstDay: first.experience,
      secondDay: second.experience,
    })
    await page().close()
  }
}

export async function testEnhancedSecondaryStats(
  context: AbilityScenario,
  armorerOnly: boolean,
): Promise<void> {
  if (armorerOnly) return testArmorer(context)

  await testLearning(context)
  await testLearningAtCap(context)
  await testSorcery(context)
  await testArmorer(context)
}

async function testLearningAtCap(context: AbilityScenario): Promise<void> {
  const { boot, command, state, wait, page, report } = context
  await boot({
    enabled: false,
    adventureFixture: 'enhanced-learning-cap',
    artifactLanguage: 'en',
    heroLevelLimit: 2,
    adventureChoices: [
      [0, 0],
      [59, 1],
    ],
  })
  assert.equal((await inspectHero(context)).experience, 900)
  await command(orderCodes.endTurn)
  await wait(
    () =>
      goonkMobileState.day === 2 &&
      (goonkMobileState.mode === 'dialog' ||
        (goonkMobileState.mode === 'map' && goonkMobileState.turn)),
  )
  if ((await state()).mode === 'dialog') {
    const choices = page().locator('[data-dialog-choice]')
    if (await choices.count()) await choices.first().tap()

    await page().locator('[data-dialog-confirm]').tap()
  }

  await wait(() => goonkMobileState.mode === 'map' && goonkMobileState.turn)
  const capped = await inspectHero(context)
  assert.equal(capped.experience, 1000)
  assert.equal(capped.level, 2)
  await command(orderCodes.endTurn)
  await wait(
    () =>
      goonkMobileState.mode === 'map' &&
      goonkMobileState.turn &&
      goonkMobileState.day === 3,
  )
  assert.equal((await inspectHero(context)).experience, 1000)
  report.scenarios.push({
    learningStart: 900,
    scenarioLevelCap: 2,
    cappedExperience: 1000,
  })
  await page().close()
}
