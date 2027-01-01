import { orderCodes } from '../../src/browser/engine/order-codes.mts'
import assert from 'node:assert/strict'
import type { WarfareScenario } from './wog-town-cases.types.mts'

declare const goonkMobileState: NonNullable<typeof globalThis.goonkMobileState>

export async function testWarfare({
  boot,
  sheet,
  state,
  command,
  wait,
  approachEnemy,
  page,
  save,
  report,
}: WarfareScenario): Promise<void> {
  for (const enabled of [0, 1]) {
    await boot({
      enabled: false,
      adventureFixture: 'warfare',
      adventureChoices: [
        [34, 0],
        [36, 1],
        [48, enabled],
      ],
      artifactLanguage: 'en',
      enemyType: 'core:archer',
      enemyCount: 45,
    })
    let hero = await sheet()
    const skillNames = hero.skills.map((skill) => skill.name)
    if (enabled) {
      assert(skillNames.includes('Warfare'))
      assert(
        !skillNames.some((name) =>
          ['Artillery', 'Ballistics', 'First Aid'].includes(name),
        ),
      )
      const warfare = hero.skills.find((skill) => skill.name === 'Warfare')
      if (warfare === undefined) {
        throw new Error('Missing Warfare skill')
      }

      assert.equal(warfare.mastery, 'Expert')
    } else {
      assert(!skillNames.includes('Warfare'))
      for (const name of ['Artillery', 'Ballistics', 'First Aid'])
        assert(skillNames.includes(name))
    }

    await command(orderCodes.closeHero)
    await wait(() => goonkMobileState.mode === 'map')
    if (enabled) {
      const bytes = await save()
      await page().close()
      await boot({ save: [...bytes], artifactLanguage: 'en' })
      hero = await sheet()
      assert.deepEqual(
        hero.skills.map((skill) => skill.name),
        skillNames,
      )
      await command(orderCodes.closeHero)
      await wait(() => goonkMobileState.mode === 'map')
    }

    const ballista = hero.warMachines.find((machine) => machine.artifact === 4)
    assert.equal(ballista?.stats.damagePercent, enabled ? 160 : 120)
    await approachEnemy()
    await wait(() => goonkMobileState.mode === 'battle')
    await command(orderCodes.endBattleOpening)
    await wait(() => goonkMobileState.battleUnits?.some((unit) => unit.enemy))
    const catapult = (await state()).battleUnits.find(
      (unit) => !unit.enemy && unit.key === 'core:catapult',
    )
    assert.equal(catapult?.remainingShots, enabled ? 8 : 4)
    if (ballista === undefined || catapult === undefined) {
      throw new Error('Missing war machine')
    }

    report.scenarios.push({
      enabled: Boolean(enabled),
      skillNames,
      shots: catapult.remainingShots,
      shotDamagePercent: ballista.stats.damagePercent,
    })
    await page().close()
  }
}
