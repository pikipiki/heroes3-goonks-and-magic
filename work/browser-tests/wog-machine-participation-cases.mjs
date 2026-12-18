import assert from 'node:assert/strict'
import { selectHeroTab } from './native-ui-actions.mjs'

export async function testMachineParticipation({
  boot,
  sheet,
  state,
  approachEnemy,
  command,
  wait,
  page,
  save,
  report,
}) {
  const options = {
    enabled: false,
    adventureFixture: 'machine-participation',
    adventureChoices: [
      [34, 0],
      [36, 1],
    ],
    enemyType: 'core:archer',
    enemyCount: 65,
  }
  await boot(options)
  let hero = await sheet()
  assert.deepEqual(
    hero.warMachines.map((machine) => machine.artifact).sort(),
    [3, 4, 5, 6],
  )
  await selectHeroTab(page(), 'war-machines')
  const setMachine = async (artifact, active) => {
    const control = page().locator(`[data-war-machine="${artifact}"]`)
    await control.scrollIntoViewIfNeeded()
    await control.tap()
    await wait(
      ([machineId, expected]) =>
        goonkMobileState.heroWindow?.warMachines?.find(
          (machine) => machine.artifact === machineId,
        )?.active === expected,
      [artifact, active],
    )
  }
  await setMachine(3, false)
  await setMachine(4, false)
  await setMachine(6, false)
  await setMachine(6, true)
  await command(63)
  await wait(() => goonkMobileState.mode === 'map')
  const bytes = await save()
  await page().close()

  await boot({ save: [...bytes] })
  hero = await sheet()
  assert.deepEqual(
    hero.warMachines.map(({ artifact, active }) => [artifact, active]),
    [
      [4, false],
      [6, true],
      [5, true],
      [3, false],
    ],
  )
  await command(63)
  await wait(() => goonkMobileState.mode === 'map')
  await approachEnemy()
  await wait(() => goonkMobileState.mode === 'battle')
  await command(15)
  await wait(() => goonkMobileState.battleUnits?.some((unit) => unit.enemy))
  const units = (await state()).battleUnits
    .filter((unit) => !unit.enemy)
    .map((unit) => unit.key)
  assert(!units.includes('core:catapult'))
  assert(!units.includes('core:ballista'))
  assert(units.includes('core:firstAidTent'))
  assert(units.includes('core:ammoCart'))
  report.scenarios.push({
    savedReserve: ['catapult', 'ballista'],
    fieldUnits: units,
  })
  await page().close()
}
