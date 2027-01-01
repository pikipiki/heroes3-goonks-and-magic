import { orderCodes } from '../../src/browser/engine/order-codes.mts'
import assert from 'node:assert/strict'
import type {
  FirstAidScenario,
  MassCureScenario,
} from './wog-battle-cases.types.mts'

declare const goonkMobileState: NonNullable<typeof globalThis.goonkMobileState>

export async function testFirstAidMagic({
  boot,
  sheet,
  state,
  approachEnemy,
  command,
  wait,
  page,
  report,
}: FirstAidScenario): Promise<void> {
  for (const [magic, balance] of [
    [0, 0],
    [1, 0],
    [1, 1],
  ] satisfies [number, number][]) {
    await boot({
      enabled: false,
      adventureFixture: 'first-aid-magic',
      adventureChoices: [
        [34, balance],
        [36, 0],
        [47, magic],
      ],
      enemyType: 'core:archer',
      enemyCount: 29,
      artifactLanguage: 'en',
    })
    const hero = await sheet()
    await command(orderCodes.closeHero)
    await wait(() => goonkMobileState.mode === 'map')
    await approachEnemy()
    await wait(() => goonkMobileState.mode === 'battle')
    await command(orderCodes.endBattleOpening)
    await wait(() => goonkMobileState.canAct && goonkMobileState.activeUnit)

    const tent = (await state()).battleUnits.find(
      (unit) => !unit.enemy && unit.key === 'core:firstAidTent',
    )
    if (tent === undefined) {
      throw new Error('Missing first aid tent')
    }

    const expectedTents =
      1 + (magic ? 2 * (balance ? 1 : Math.floor(hero.level / 4) + 1) : 0)
    assert.equal(tent?.count, expectedTents)
    await command(orderCodes.aimSpell, 0)
    await wait(() => goonkMobileState.mode === 'spellbook')
    const spells = (await state()).spellbook.spells.map((spell) => spell.id)
    for (const spell of [37, 38, 39])
      assert.equal(spells.includes(spell), Boolean(magic))

    if (magic && !balance) {
      assert(spells.includes(24))
      await verifyMassCure({ command, state, wait, tent })
    }

    report.scenarios.push({
      magic: Boolean(magic),
      balance: Boolean(balance),
      tents: tent.count,
      spells,
    })
    await page().close()
  }
}

async function verifyMassCure({
  command,
  state,
  wait,
  tent,
}: MassCureScenario): Promise<void> {
  await command(orderCodes.selectSpell, 24)
  await wait(() => goonkMobileState.mode === 'battle')
  if ((await state()).spellTargeting) {
    const target = (await state()).battleCells.find((cell) => cell.spellTarget)
    assert(target)
    await command(orderCodes.aimSpell, 3, target.hex)
  }

  await wait(() => goonkMobileState.battleCamera?.label === 'Death Ripple')

  for (let turn = 0; turn < 12; turn++) {
    await wait(() => goonkMobileState.canAct && goonkMobileState.activeUnit)
    const battle = await state()
    const active = battle.activeUnit
    const wounded = battle.battleUnits.filter(
      (unit) =>
        !unit.enemy &&
        unit.armySlot >= 0 &&
        unit.currentHealth < unit.maximumHealth,
    )
    if (active.stackId === tent.stackId && wounded.length > 0) {
      if (wounded[0] === undefined || wounded[0].occupied[0] === undefined) {
        throw new Error('Missing wounded unit position')
      }

      await command(orderCodes.aimSpell, 4, wounded[0].occupied[0])
      await wait(
        (actor) =>
          goonkMobileState.battleCamera?.kind === 'spell' &&
          goonkMobileState.battleCamera?.label === 'Cure' &&
          goonkMobileState.battleCamera?.actor?.stackId === actor,
        tent.stackId,
        12000,
      )
      assert(
        (await state()).battleCamera.targets.length >= 2,
        'Expert Cure must affect both allied troops',
      )
      break
    }

    assert(turn < 11, 'Expected a wounded unit during the tent turn')
    await command(orderCodes.defendInBattle, active.stackId, battle.round)
    await wait(
      ([previous, round]) =>
        !goonkMobileState.canAct ||
        goonkMobileState.activeUnit?.stackId !== previous ||
        goonkMobileState.round !== round,
      [active.stackId, battle.round],
    )
  }
}
