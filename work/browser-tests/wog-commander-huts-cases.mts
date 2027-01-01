import { orderCodes } from '../../src/browser/engine/order-codes.mts'
import assert from 'node:assert/strict'
import type { CommanderHutScenario } from './wog-commander-cases.types.mts'

declare const goonkMobileState: NonNullable<typeof globalThis.goonkMobileState>

export async function testCommanderHuts({
  boot,
  sheet,
  state,
  command,
  wait,
  approachEnemy,
  page,
  report,
}: CommanderHutScenario): Promise<void> {
  for (const [enabled, accept, stat] of [
    [0, false, false],
    [1, false, false],
    [1, true, false],
    [1, true, true],
  ] satisfies [number, boolean, boolean][]) {
    await boot({
      enabled: false,
      adventureFixture: stat ? 'commander-hut-stat' : 'commander-hut',
      adventureChoices: [
        [0, 1],
        [50, enabled],
      ],
      artifactLanguage: 'en',
    })
    await approachEnemy(2)
    await wait(() => goonkMobileState.mode === 'dialog')
    const first = (await state()).dialogPresentation
    const offered = first.lines.join(' ').includes('train your commander')
    assert.equal(offered, Boolean(enabled))
    if (offered) {
      const dialog = page().locator('.dialog-presentation')
      const action = accept
        ? dialog.locator('[data-dialog-confirm]')
        : dialog.getByRole('button', { name: 'Close', exact: true })
      await action.tap()
      await wait(
        (original) =>
          goonkMobileState.mode !== 'dialog' ||
          goonkMobileState.dialogPresentation?.lines?.join(' ') !== original,
        first.lines.join(' '),
      )
    }

    await wait(() => ['map', 'dialog'].includes(goonkMobileState.mode))
    if ((await state()).mode === 'dialog') await command(orderCodes.confirm)

    await wait(() => goonkMobileState.mode === 'map')
    const hero = await sheet()
    assert(
      hero.skills.some((skill) =>
        stat ? skill.name === 'Ballistics' : /offen[cs]e/i.test(skill.name),
      ),
      JSON.stringify(hero.skills),
    )
    await command(orderCodes.openCommander)
    await wait(() => goonkMobileState.dialogPresentation?.commanderTree)
    const commander = (await state()).dialogPresentation.commanderTree
    assert.equal(
      commander.abilities.find((ability) => ability.id === 102)?.learned,
      accept && !stat,
    )
    assert.equal(
      commander.skills.find((skill) => skill.id === 0)?.rank,
      stat ? 1 : 0,
    )
    report.scenarios.push({
      enabled: Boolean(enabled),
      accepted: accept,
      learnedMaximumDamage: accept && !stat,
      increasedCommanderAttack: stat,
      heroLearnedHutSkill: true,
    })
    await page().close()
  }
}
