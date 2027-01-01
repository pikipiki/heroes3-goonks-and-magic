import { orderCodes } from '../../src/browser/engine/order-codes.mts'
import assert from 'node:assert/strict'
import type {
  SecondaryFrame,
  CombatScenario,
  CombatStats,
  FortuneStats,
} from './wog-secondary-cases.types.mts'

declare const goonkMobileState: SecondaryFrame

async function encounter(
  { approachEnemy, command, state, wait }: CombatScenario,
  aboard = false,
): Promise<void> {
  if (aboard) {
    const initial = await state()
    if (initial.heroes[0] === undefined) {
      throw new Error('Missing hero')
    }

    assert.equal(initial.heroes[0].movementLimit, 3750)
    assert(initial.movement > 0)
  }

  await approachEnemy()
  await wait(() => goonkMobileState.mode === 'battle', null, 12000)
  await command(orderCodes.endBattleOpening)
  await wait(
    () => goonkMobileState.canAct && goonkMobileState.battleUnits?.length,
  )
}

async function testNavigation(context: CombatScenario): Promise<void> {
  const { boot, page, state, report } = context
  const stats: CombatStats[] = []
  for (const [aboard, active] of [
    [true, 0],
    [true, 1],
    [false, 0],
    [false, 1],
  ] satisfies [boolean, number][]) {
    await boot({
      enabled: false,
      adventureFixture: aboard
        ? 'enhanced-navigation'
        : 'enhanced-navigation-land',
      enemyCount: 15,
      enemyHero: aboard,
      adventureSeed: 15,
      artifactLanguage: 'en',
      adventureChoices: [
        [0, 0],
        [60, active],
      ],
    })
    await encounter(context, aboard)
    const peasant = (await state()).battleUnits.find(
      (unit) => !unit.enemy && unit.key === 'core:peasant',
    )
    assert(peasant)
    stats.push({ attack: peasant.attack, defense: peasant.defense })
    await page().close()
  }

  const [sea, seaEnhanced, land, landEnhanced] = stats
  if (sea === undefined || seaEnhanced === undefined) {
    throw new Error('Missing sea stats')
  }

  assert.deepEqual(seaEnhanced, {
    attack: sea.attack + 3,
    defense: sea.defense + 3,
  })
  if (land === undefined || landEnhanced === undefined) {
    throw new Error('Missing land stats')
  }

  assert.deepEqual(landEnhanced, land)
  report.scenarios.push({
    navigation: 'expert',
    sea,
    seaEnhanced,
    land,
    landEnhanced,
  })
}

async function testMysticism(context: CombatScenario): Promise<void> {
  const { boot, command, page, resolve, state, wait, report } = context
  for (const active of [0, 1]) {
    await boot({
      enabled: false,
      adventureFixture: 'enhanced-mysticism',
      enemyHero: true,
      artifactLanguage: 'en',
      adventureChoices: [
        [0, 0],
        [65, active],
      ],
    })
    const initial = (await state()).heroMana
    assert.equal(initial, 100)
    await encounter(context)
    const battle = await state()
    assert.equal(battle.heroMana, active ? 60 : initial)
    const goblin = battle.battleUnits.find(
      (unit) => unit.enemy && unit.key === 'core:goblin',
    )
    assert(goblin)
    await command(orderCodes.aimSpell, 0)
    await wait(() => goonkMobileState.mode === 'spellbook')
    await page().locator('[data-spell="15"]').tap()
    await page().locator('[data-cast-spell]').tap()
    await wait(() => goonkMobileState.selectedSpellId === 15)
    if (goblin.occupied[0] === undefined) {
      throw new Error('Missing goblin position')
    }

    await command(orderCodes.aimSpell, 3, goblin.occupied[0])
    await wait(
      (previousMana) => goonkMobileState.heroMana < previousMana,
      battle.heroMana,
    )
    const remaining = (await state()).heroMana
    assert.equal(remaining, battle.heroMana - 5)
    await resolve()
    const restored = (await state()).heroMana
    assert.equal(restored, initial - 5)
    report.scenarios.push({
      mysticism: 'expert',
      enabled: Boolean(active),
      initial,
      battle: battle.heroMana,
      remaining,
      restored,
    })
    await page().close()
  }
}

async function captureFortune(
  context: CombatScenario,
  active: number,
  adventureSeed: number,
): Promise<FortuneStats[]> {
  const { boot, page, state } = context
  await boot({
    enabled: false,
    adventureFixture: 'enhanced-luck',
    enemyCount: 6,
    adventureSeed,
    artifactLanguage: 'en',
    adventureChoices: [
      [0, 0],
      [64, active],
    ],
  })
  await encounter(context)
  const units = (await state()).battleUnits
    .filter((unit) => !unit.enemy)
    .map((unit) => ({
      key: unit.key,
      attack: unit.attack,
      defense: unit.defense,
      fortune: Boolean(unit.spellEffects?.some((effect) => effect.id === 51)),
    }))
  await page().close()

  return units
}

async function testLuck(context: CombatScenario): Promise<void> {
  for (let seed = 15; seed < 23; seed++) {
    const enhanced = await captureFortune(context, 1, seed)
    if (!enhanced.some((unit) => unit.fortune)) continue

    const ordinary = await captureFortune(context, 0, seed)
    assert.equal(ordinary.length, 3)
    for (const unit of enhanced) {
      const control = ordinary.find((entry) => entry.key === unit.key)
      assert(control)
      assert.equal(control.fortune, false)
      assert.equal(unit.attack, control.attack + (unit.fortune ? 2 : 0))
      assert.equal(unit.defense, control.defense + (unit.fortune ? 2 : 0))
    }

    context.report.scenarios.push({ luck: 'expert', seed, enhanced, ordinary })

    return
  }

  assert.fail('No Fortune cast in the fixed set of battle seeds')
}

export async function testEnhancedSecondaryCombat(
  context: CombatScenario,
  navigationOnly: boolean,
): Promise<void> {
  if (navigationOnly) return testNavigation(context)

  await testMysticism(context)
  await testLuck(context)
  await testNavigation(context)
}
