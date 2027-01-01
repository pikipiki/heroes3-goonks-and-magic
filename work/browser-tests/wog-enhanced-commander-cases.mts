import { orderCodes } from '../../src/browser/engine/order-codes.mts'
import assert from 'node:assert/strict'
import type {
  EnhancedFrame,
  EnhancedScenario,
  EnhancedSpell,
} from './wog-commander-cases.types.mts'

declare const goonkMobileState: EnhancedFrame

export async function testEnhancedCommanders({
  boot,
  sheet,
  state,
  command,
  wait,
  approachEnemy,
  page,
  report,
}: EnhancedScenario): Promise<void> {
  for (const enabled of [0, 1]) {
    await boot({
      enabled: false,
      adventureFixture: 'commander-power-stone',
      adventureChoices: [
        [0, 1],
        [51, enabled],
      ],
      artifactLanguage: 'en',
    })
    await approachEnemy(2)
    await wait(() => goonkMobileState.dialogPresentation)
    const stone = (await state()).dialogPresentation.lines.join(' ')
    assert.match(stone, enabled ? /new lesson/i : /Opal of Magic/i)
    await command(orderCodes.confirm)
    await wait(() => goonkMobileState.mode === 'map')
    await sheet()
    await command(orderCodes.openCommander)
    await wait(() => goonkMobileState.dialogPresentation?.commanderTree)
    const { unit, commanderTree } = (await state()).dialogPresentation
    assert.equal(unit.name, 'Paladin')
    assert.equal(unit.health, enabled ? 45 : 40)
    assert.equal(unit.speed, enabled ? 5 : 4)
    assert.equal(unit.damageMax, enabled ? 15 : 12)
    const learned = commanderTree.abilities.filter((ability) => ability.learned)
    assert.equal(learned.length, enabled ? 2 : 0)
    assert.equal(
      learned.some((ability) => ability.id === 105),
      Boolean(enabled),
    )
    report.scenarios.push({
      enabled: Boolean(enabled),
      stats: { health: unit.health, speed: unit.speed, damage: unit.damageMax },
      learnedAbilities: learned.map((ability) => ability.id),
    })
    await page().close()
  }

  await testEnhancedSpell({
    boot,
    state,
    command,
    wait,
    approachEnemy,
    page,
    report,
  })
}

async function testEnhancedSpell({
  boot,
  state,
  command,
  wait,
  approachEnemy,
  page,
  report,
}: EnhancedSpell): Promise<void> {
  await boot({
    enabled: false,
    adventureFixture: 'commander-double-spell',
    enemyCount: 20,
    adventureChoices: [
      [0, 1],
      [51, 1],
    ],
    artifactLanguage: 'en',
  })
  await approachEnemy()
  await wait(() => goonkMobileState.mode === 'battle')
  await command(orderCodes.endBattleOpening)
  await wait(() => goonkMobileState.canAct && goonkMobileState.canRetreat)
  for (let turn = 0; turn < 8; ++turn) {
    const snapshot = await state()
    if (snapshot.activeUnit?.commander) break

    await command(
      orderCodes.defendInBattle,
      snapshot.activeStack,
      snapshot.round,
    )
    await wait(
      (unit) =>
        goonkMobileState.canAct && goonkMobileState.activeStack !== unit,
      snapshot.activeStack,
    )
  }

  const before = await state()
  assert.match(before.activeUnit?.name, /hierophant/i)
  const active = before.battleUnits.find(
    (unit) => unit.stackId === before.activeStack,
  )
  assert(active)
  const target = before.battleUnits.find(
    (unit) => unit.key === 'core:archangel',
  )
  assert(target)
  await command(orderCodes.aimSpell, 1)
  await wait(() => /shield/i.test(goonkMobileState.selectedSpell))
  if (target.occupied[0] === undefined) {
    throw new Error('Missing target position')
  }

  await command(orderCodes.aimSpell, 3, target.occupied[0])
  await wait((unit) => {
    const current = goonkMobileState.battleUnits?.find(
      (row) => row.stackId === unit,
    )
    const names = current?.spellEffects?.map((effect) => effect.name) ?? []

    return names.includes('Shield') && names.includes('Mirth')
  }, target.stackId)
  const after = await state()
  const commander = after.battleUnits.find(
    (unit) => unit.stackId === active.stackId,
  )
  if (commander === undefined) {
    throw new Error('Missing commander')
  }

  assert.equal(commander.remainingCasts, active.remainingCasts - 1)
  report.scenarios.push({ appliedSpells: ['Shield', 'Mirth'], chargesUsed: 1 })
  await page().close()
}
