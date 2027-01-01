import { orderCodes } from '../../src/browser/engine/order-codes.mts'
import assert from 'node:assert/strict'
import { compileErm } from '../../scripts/era-bridge/campaigns/parser.mjs'
import type { TrainingProgram } from './wog-spell-cases.types.mts'
import type { SkillFrame, SkillScenario } from './wog-commander-cases.types.mts'

declare const goonkMobileState: SkillFrame

const scriptProgram: TrainingProgram = compileErm(
  Buffer.from(`ZVSE
!#IF:M^COMMANDER SKILLS START^;
!#CO6:X1/1000000000;
!#HE6:E1000;
!#IF:M^COMMANDER SKILLS END^;`),
  { source: 'Private commander skills progression witness' },
)
scriptProgram.originalMessages = [
  'ZVSE private native companion town continuation',
]

export async function testCommanderAllSkills({
  boot,
  command,
  state,
  wait,
  page,
  report,
}: SkillScenario): Promise<void> {
  await boot({
    enabled: false,
    adventureChoices: [[0, 1]],
    scriptTown: true,
    scriptProgram,
    commanderWordFixture: { hero: 'core:christian' },
    levelArtifactChoice: 0,
    expectedDialog: 'source-campaign',
  })
  let completed = false
  for (let turn = 0; turn < 80; turn++) {
    await wait(() => goonkMobileState.dialogPresentation)
    const snapshot = await state()
    const dialog = snapshot.dialogPresentation
    if (!dialog) continue

    if (dialog.lines?.includes('COMMANDER SKILLS END')) {
      completed = true
      break
    }

    const tree = dialog.commanderTree
    if (tree) {
      const available =
        tree.skills.find((skill) => skill.selectable) ??
        tree.abilities.find((ability) => ability.selectable)
      assert(available)
      const skillId = available.id
      if (tree.selectedSkill !== skillId) {
        await command(orderCodes.selectCommanderSkill, skillId)
        await wait(
          (chosenSkill) =>
            goonkMobileState.dialogPresentation?.commanderTree
              ?.selectedSkill === chosenSkill,
          skillId,
        )
      }
    }

    await page().locator('[data-dialog-confirm]:visible').tap()
    await wait(
      (previous) => {
        const next = goonkMobileState.dialogPresentation

        return (
          next &&
          (next.queryId !== previous.queryId ||
            next.commanderTree?.level !== previous.level)
        )
      },
      { queryId: dialog.queryId, level: tree?.level },
    )
  }

  assert(completed)
  await page().locator('[data-dialog-confirm]:visible').tap()
  await wait(() => goonkMobileState.mode === 'map' && goonkMobileState.turn)
  await command(orderCodes.openHero)
  await wait(() => goonkMobileState.mode === 'hero')
  await command(orderCodes.openCommander)
  await wait(() => goonkMobileState.dialogPresentation?.commanderTree)
  const latestTree = (await state()).dialogPresentation?.commanderTree
  assert(latestTree)
  assert.equal(latestTree.skills.length, 6)
  assert(latestTree.skills.every((skill) => skill.rank === latestTree.maxRank))
  assert(latestTree.abilities.every((ability) => ability.learned))
  report.scenarios.push({
    baseSkills: 6,
    specialAbilities: latestTree.abilities.length,
  })
  await page().close()
}
