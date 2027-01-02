import { orderCodes } from '../../src/browser/engine/order-codes.mts'
import assert from 'node:assert/strict'
import {
  captureDetails,
  detailBaseline,
  detailLanguage,
  reviewArtifactSets,
  reviewCommanderChoice,
} from './wog-advanced-review.mjs'

import type {
  AdvancedFrame,
  EquipmentScenario,
  SetScenario,
  CareerScenario,
  WizardScenario,
} from './wog-final-advanced-cases.types.mts'

declare const goonkMobileState: AdvancedFrame

async function closeHero({ command, wait }: SetScenario): Promise<void> {
  await command(orderCodes.closeHero)
  await wait(() => goonkMobileState.mode === 'map')
}

export async function testMapRuleSelection(
  context: SetScenario,
): Promise<void> {
  const { boot, page, report, save, sheet } = context
  for (const [mode, expectedLevel] of [
    [4, 5],
    [5, 1],
  ] satisfies [number, number][]) {
    await boot({
      enabled: false,
      adventureChoices: [
        [37, 1],
        [8, 1],
        [73, mode],
      ],
      adventureSeed: 15,
    })
    const hero = await sheet()
    assert.equal(hero.level, expectedLevel)
    await closeHero(context)
    const checkpoint = await save()
    await page().close()
    await boot({ save: checkpoint })
    assert.equal((await sheet()).level, expectedLevel)
    report.scenarios.push({ mode, level: expectedLevel })
    await page().close()
  }
}

export async function testArtifactSets(context: SetScenario): Promise<void> {
  const { boot, page, report, sheet, command, state, wait, save, output } =
    context
  const values = []
  for (const active of [0, 1]) {
    await boot({
      enabled: false,
      adventureFixture: 'advanced-artifact-set',
      adventureChoices: [
        [0, 0],
        [71, active],
      ],
      adventureSeed: 15,
      artifactLanguage: detailLanguage,
    })
    const fullSet = (await sheet()).primarySkills
    values.push(fullSet)
    if (active) {
      const boots = (await state()).equipment.find((item) => item.slot === 8)
      assert(boots)

      const move = async (
        origin: number,
        destination: number,
      ): Promise<void> => {
        await command(orderCodes.pressArtifact, origin)
        await wait(() => !!goonkMobileState.heroWindow?.picked)
        await command(orderCodes.pressArtifact, destination)
        await wait(() => !goonkMobileState.heroWindow?.picked)
      }

      await move(boots.slot, 19)
      assert.deepEqual(
        (await state()).heroWindow.primarySkills,
        fullSet.map((points, index) => points - (index < 2 ? 2 : 3)),
      )
      if (!detailBaseline && output) {
        await reviewArtifactSets(page(), output)
      } else if (detailBaseline)
        await captureDetails(page(), output, 'artifact-sets')

      await move(19, boots.slot)
      assert.deepEqual((await state()).heroWindow.primarySkills, fullSet)
      await closeHero(context)
      const checkpoint = await save()
      await page().close()
      await boot({ save: checkpoint, artifactLanguage: detailLanguage })
      assert.deepEqual((await sheet()).primarySkills, fullSet)
    }

    await page().close()
  }

  if (values[0] === undefined) {
    throw new Error('Missing values[0]')
  }

  assert.deepEqual(
    values[1],
    values[0].map((point) => point + 7),
  )
  report.scenarios.push({
    set: 'dragon',
    primarySkills: values,
    unequipAndReload: true,
  })
}

export async function testCommanderCareer(
  context: CareerScenario,
): Promise<void> {
  const {
    boot,
    page,
    report,
    sheet,
    command,
    wait,
    state,
    approachEnemy,
    save,
    output,
  } = context
  await boot({
    enabled: false,
    adventureFixture: 'advanced-commander-career',
    adventureChoices: [
      [0, 1],
      [71, 1],
    ],
    heroLevelLimit: 1,
    artifactLanguage: detailLanguage,
    adventureSeed: 15,
  })
  await approachEnemy()
  await wait(() => goonkMobileState.mode === 'battle')
  await command(orderCodes.endBattleOpening)
  await wait(() => goonkMobileState.canAct)
  const first = await state()
  assert(first.activeUnit?.commander, first.activeUnit?.name)
  const guard = first.battleUnits.find((unit) => unit.enemy)
  assert(guard)
  await command(orderCodes.aimSpell, 4, guard.occupied[0])
  await wait(() => goonkMobileState.mode === 'dialog')
  for (let dialogs = 0; dialogs < 8; ++dialogs) {
    const snapshot = await state()
    if (
      snapshot.dialogPresentation?.lines?.some((line) =>
        /Choose a specialization|Choisis une spécialisation/.test(line),
      )
    ) {
      assert.equal(
        await page().locator('button[data-progression-choice]').count(),
        9,
      )
      await reviewCommanderChoice(page(), output)
      break
    }

    if (snapshot.dialogKind === 'commander-level-up') {
      const skill = snapshot.dialogPresentation.choices.find(
        (choice) => choice.selectable && Number.isInteger(choice.skillId),
      )
      if (skill) await command(orderCodes.selectCommanderSkill, skill.skillId)
    }

    await command(orderCodes.confirm)
    await page().waitForTimeout(300)
  }

  await wait(() => goonkMobileState.mode === 'map')
  const checkpoint = await save()
  for (const reloaded of [false, true]) {
    if (reloaded)
      await boot({ save: checkpoint, artifactLanguage: detailLanguage })

    await sheet()
    await command(orderCodes.openCommander)
    await wait(() => goonkMobileState.dialogKind === 'commander')
    assert.match(
      (await state()).dialogPresentation.unit.name,
      /Fighter|Combattant|Guerrier/,
    )
    await page().close()
  }

  report.scenarios.push({ commander: 'Fighter', survivedReload: true })
}

export async function testClassSetEquipment({
  boot,
  page,
  report,
  sheet,
  state,
}: EquipmentScenario): Promise<void> {
  const statistics = []
  for (const active of [0, 1]) {
    await boot({
      enabled: false,
      adventureFixture: 'advanced-class-artifacts',
      adventureChoices: [
        [0, 0],
        [71, active],
      ],
      artifactLanguage: 'en',
      adventureSeed: 15,
    })
    statistics.push((await sheet()).primarySkills)
    const equipment = (await state()).equipment.map((artifact) => artifact.name)
    for (const item of [
      'Helmet of the Commander',
      'Precious Longsword',
      'Boots of Quicksand',
    ])
      assert(equipment.includes(item), equipment.join(', '))

    await page().close()
  }

  if (statistics[0] === undefined) {
    throw new Error('Missing statistics[0]')
  }

  assert.deepEqual(
    statistics[1],
    statistics[0].map((points) => points + 3),
  )
  report.scenarios.push({ classSet: 'Warrior', primarySkills: statistics })
}

export async function testWizardSetCast(
  context: WizardScenario,
): Promise<void> {
  const { boot, page, report, command, wait, state, approachEnemy } = context
  await boot({
    enabled: false,
    adventureFixture: 'advanced-wizard-set',
    enemyType: 'core:goblin',
    enemyCount: 350,
    adventureChoices: [
      [0, 0],
      [71, 1],
    ],
    artifactLanguage: 'en',
    adventureSeed: 15,
  })
  await approachEnemy()
  await wait(() => goonkMobileState.mode === 'battle')
  await command(orderCodes.endBattleOpening)
  await wait(() => goonkMobileState.canAct && goonkMobileState.heroCanCast)
  const initialRound = (await state()).round
  for (const attempt of [1, 2]) {
    const before = (await state()).battleUnits.find((unit) => unit.enemy)
    if (before === undefined) {
      throw new Error('Missing before')
    }

    await command(orderCodes.aimSpell, 0)
    await wait(() => goonkMobileState.mode === 'spellbook')
    await page().locator('[data-spell="15"]').tap()
    await page().locator('[data-cast-spell]').tap()
    await wait(() => goonkMobileState.selectedSpellId === 15)
    await command(orderCodes.aimSpell, 3, before.occupied[0])
    await wait(
      ({ stackId, count }) => {
        const ready = goonkMobileState.canAct
        if (!ready) {
          return ready
        }

        const remaining = goonkMobileState.battleUnits?.find(
          (unit) => unit.stackId === stackId,
        )?.count

        return remaining !== undefined && remaining < count
      },
      { stackId: before.stackId, count: before.count },
    )
    const after = await state()
    assert.equal(after.round, initialRound)
    assert.equal(after.heroSpellCastLimitReached, attempt === 2)
  }

  report.scenarios.push({ wizardSet: 'two casts in one round' })
  await page().close()
}
