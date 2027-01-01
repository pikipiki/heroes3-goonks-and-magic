import { orderCodes } from '../../src/browser/engine/order-codes.mts'
import assert from 'node:assert/strict'
import type {
  SanctuaryTravel,
  SanctuaryScenario,
  SanctuaryFrame,
} from './wog-commander-cases.types.mts'

declare const goonkMobileState: SanctuaryFrame

export async function testCommanderSanctuary({
  boot,
  state,
  approachEnemy,
  command,
  wait,
  page,
  report,
}: SanctuaryScenario): Promise<void> {
  await boot({
    enabled: false,
    adventureFixture: 'commander-sanctuary',
    adventureChoices: [
      [0, 1],
      [44, 1],
    ],
    artifactLanguage: 'en',
  })
  await approachEnemy()
  await wait(() => goonkMobileState.mode === 'battle')
  await command(orderCodes.endBattleOpening)
  await wait(
    () => goonkMobileState.canUseMagic && goonkMobileState.battleUnits?.length,
  )
  assert(
    (await state()).battleUnits.some(
      (unit) => unit.armySlot === -2 && !unit.enemy,
    ),
  )
  await command(orderCodes.aimSpell)
  await wait(() => goonkMobileState.mode === 'spellbook')
  await command(orderCodes.selectSpell, 26)
  await wait(
    () =>
      goonkMobileState.dialogKind === 'battle-result' ||
      goonkMobileState.spellTargeting,
  )
  if ((await state()).spellTargeting) {
    const target = (await state()).battleCells.find((cell) => cell.spellTarget)
    assert(target)
    await command(orderCodes.aimSpell, 3, target.hex)
  }

  await wait(() => goonkMobileState.dialogKind === 'battle-result')
  assert.equal((await state()).battleResult.won, true)
  await command(orderCodes.confirm)
  await wait(() => goonkMobileState.mode === 'map' && goonkMobileState.turn)
  const before = (await state()).resources

  await moveTowards('dialog', { approachEnemy, wait, state, command })
  assert.equal((await state()).mode, 'dialog')
  if (
    !(await state()).dialogPresentation.lines
      .join(' ')
      .includes('Resurrect your commander')
  ) {
    await command(orderCodes.confirm)
  }

  await wait(() =>
    goonkMobileState.dialogPresentation?.lines?.some((line) =>
      line.includes('Resurrect your commander'),
    ),
  )
  await page().locator('[data-dialog-confirm]').tap()
  await wait(() => goonkMobileState.mode === 'map' && goonkMobileState.turn)
  const after = (await state()).resources
  const spent = [before[4] - after[4], before[5] - after[5]].sort()
  assert.deepEqual(spent, [0, 2])

  await moveTowards('battle', { approachEnemy, wait, state, command })
  assert.equal((await state()).mode, 'battle')
  await command(orderCodes.endBattleOpening)
  await wait(() =>
    goonkMobileState.battleUnits?.some(
      (unit) => !unit.enemy && unit.armySlot === -2,
    ),
  )
  report.scenarios.push({ donation: 2, commanderReturnedToCombat: true })
  await page().close()
}

async function moveTowards(
  expected: string,
  { approachEnemy, wait, state, command }: SanctuaryTravel,
): Promise<void> {
  for (let step = 0; step < 4; step++) {
    await approachEnemy()
    await wait(
      () =>
        ['battle', 'dialog'].includes(goonkMobileState.mode) ||
        (goonkMobileState.mode === 'map' &&
          !goonkMobileState.hasPath &&
          !goonkMobileState.heroMoving),
    )
    const { mode } = await state()
    if (mode === expected) return

    if (mode === 'dialog') {
      await command(orderCodes.confirm)
      await wait(() => goonkMobileState.mode === 'map')
    }
  }
}
