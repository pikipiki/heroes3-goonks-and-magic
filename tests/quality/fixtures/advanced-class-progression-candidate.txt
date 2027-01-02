import { orderCodes } from '../../src/browser/engine/order-codes.mts'
import assert from 'node:assert/strict'

import type {
  ClassScenario,
  ClassFrame,
  ClassDialog,
  ClassHero,
  MasteryProfile,
} from './wog-advanced-class-progression-cases.types.mts'

declare const goonkMobileState: ClassFrame

async function heroSheet({
  command,
  state,
  wait,
}: ClassScenario): Promise<ClassHero> {
  await command(orderCodes.openHero)
  await wait(() => goonkMobileState.mode === 'hero')
  const hero = (await state()).heroWindow
  await command(orderCodes.closeHero)
  await wait(() => goonkMobileState.mode === 'map')

  return hero
}

function chooseClassSkill(dialog: ClassDialog, skillPriority?: RegExp): number {
  const desired =
    dialog?.choices?.findIndex(
      (choice) =>
        choice.selectable &&
        /(?:Grand)?master/i.test(choice.label) &&
        skillPriority?.test(choice.label),
    ) ?? -1
  const preferred =
    dialog?.choices?.findIndex(
      (choice) => choice.selectable && /Grandmaster/.test(choice.label),
    ) ?? -1
  let skill = desired
  if (skill < 0) {
    skill = preferred
  }

  if (skill < 0) {
    skill = dialog?.choices?.findIndex((choice) => choice.selectable) ?? -1
  }

  return skill
}

async function promoteThroughBattle(
  { approachEnemy, command, page, state, wait }: ClassScenario,
  skillPriority?: RegExp,
): Promise<string[]> {
  await approachEnemy()
  await wait(() => goonkMobileState.mode === 'battle')
  await command(orderCodes.endBattleOpening)
  await wait(() => goonkMobileState.canAutoCombat)
  await command(orderCodes.setAutoCombat, 1)
  await wait(() => goonkMobileState.mode === 'dialog')
  const announcements: string[] = []
  for (let attempt = 0; attempt < 70; attempt++) {
    const current = await state()
    if (current.mode === 'map' && current.turn) {
      await page().waitForTimeout(350)
      const afterBattle = await state()
      if (afterBattle.mode === 'map' && afterBattle.turn) return announcements

      continue
    }

    if (current.mode === 'dialog') {
      const dialog = current.dialogPresentation
      const token = JSON.stringify([
        current.dialogKind,
        dialog?.title,
        dialog?.queryId,
        dialog?.lines,
      ])
      if (dialog?.lines?.length) announcements.push(...dialog.lines)

      const skill = chooseClassSkill(dialog, skillPriority)
      if (skill >= 0)
        await page().locator(`[data-dialog-choice="${skill}"]`).tap()

      if (await page().locator('[data-dialog-confirm]:visible').count())
        await page().locator('[data-dialog-confirm]:visible').tap()
      else
        await page().evaluate((confirmOrder) => {
          const frame = globalThis.goonkMobileState
          if (frame === undefined) {
            throw new Error('Missing game state')
          }

          if (frame.mode === 'dialog') {
            const engine = globalThis.Module
            if (engine?._vcmiMobileCommand === undefined) {
              throw new Error('Missing engine command')
            }

            engine._vcmiMobileCommand(confirmOrder, 0, 0, 0, 0, 0)
          }
        }, orderCodes.confirm)

      await wait((previous) => {
        if (goonkMobileState.mode !== 'dialog') return true

        const currentDialog = goonkMobileState.dialogPresentation

        return (
          JSON.stringify([
            goonkMobileState.dialogKind,
            currentDialog?.title,
            currentDialog?.queryId,
            currentDialog?.lines,
          ]) !== previous
        )
      }, token)
    }

    await wait(
      () =>
        goonkMobileState.mode === 'dialog' ||
        (goonkMobileState.mode === 'map' && goonkMobileState.turn),
    )
  }

  throw Error(
    'Battle did not return to the adventure map: ' +
      JSON.stringify(announcements.slice(-4)),
  )
}

async function visitNobilityTown({
  command,
  page,
  state,
  wait,
}: ClassScenario): Promise<ClassDialog> {
  const entrance = { tileX: 9, tileY: 9 }
  await wait(() => goonkMobileState.mapOverview?.viewport)
  await page().evaluate(({ tileX, tileY }) => {
    const overview = globalThis.goonkMobileState?.mapOverview
    if (overview === undefined || overview === null) {
      throw new Error('Missing map')
    }

    const map = overview
    if (map.rect === undefined) {
      throw new Error('Missing map bounds')
    }

    if (Module?._vcmiMobilePointer === undefined) {
      throw new Error('Missing engine pointer')
    }

    Module._vcmiMobilePointer(
      Math.round(map.rect.x + (tileX * map.rect.w) / map.width),
      Math.round(map.rect.y + (tileY * map.rect.h) / map.height),
      5,
    )
  }, entrance)
  await wait(
    ({ tileX, tileY }) => {
      const { view, viewport } = goonkMobileState.mapOverview
      if (view === undefined) {
        throw new Error('Missing map view')
      }

      return (
        viewport.x === Math.floor(tileX + 0.5 - Math.floor(view.w / 2) / 32) &&
        viewport.y === Math.floor(tileY + 0.5 - Math.floor(view.h / 2) / 32)
      )
    },
    entrance,
    15000,
  )
  await page().evaluate(() => {
    const overview = globalThis.goonkMobileState?.mapOverview
    if (overview === undefined || overview === null) {
      throw new Error('Missing map')
    }

    const { view } = overview
    if (view === undefined) {
      throw new Error('Missing view')
    }

    if (Module?._vcmiMobilePointer === undefined) {
      throw new Error('Missing engine pointer')
    }

    Module._vcmiMobilePointer(
      view.x + Math.floor(view.w / 2),
      view.y + Math.floor(view.h / 2),
      1,
    )
  })
  await wait(() => goonkMobileState.hasPath, undefined, 15000)
  await command(orderCodes.moveHero)
  await wait(() =>
    goonkMobileState.dialogPresentation?.lines?.some((line) =>
      line.includes('Nobility attracts additional recruits'),
    ),
  )
  const dialog = (await state()).dialogPresentation
  assert.ok(dialog.choices?.some((choice) => /^25\s/.test(choice.label)))
  await command(orderCodes.confirm)

  return dialog
}

export async function testAdvancedClassMasteries(
  context: ClassScenario,
): Promise<void> {
  const { boot, page, report, save } = context
  const profiles: MasteryProfile[] = [
    ['adventurer', /Diplomacy|Navigation|Nobility/, ['Diplomacy', 'Nobility']],
    ['mage', /Wisdom/, ['Wisdom']],
  ]
  for (const [profile, priority, expected] of profiles) {
    await boot({
      enabled: false,
      adventureFixture: `masteries-${profile}`,
      adventureSeed: 15,
      artifactLanguage: 'en',
      adventureChoices: [
        [0, 0],
        [71, 1],
      ],
    })
    const notices = await promoteThroughBattle(context, priority)
    const hero = await heroSheet(context)
    const relevant = hero.skills.filter((skill) =>
      expected.includes(skill.name),
    )
    assert.equal(relevant.length, expected.length)
    assert.ok(
      relevant.every((skill) => skill.mastery === 'Grandmaster'),
      JSON.stringify({ relevant, notices }),
    )
    const bytes = await save()
    await page().close()
    await boot({ save: bytes, artifactLanguage: 'en' })
    assert.deepEqual((await heroSheet(context)).skills, hero.skills)
    const nobles =
      profile === 'adventurer' ? await visitNobilityTown(context) : null
    report.scenarios.push({ profile, skills: relevant, notices, nobles })
    await page().close()
  }
}

export async function testAdvancedClassProgression(
  context: ClassScenario,
): Promise<void> {
  const { boot, page, report, save } = context
  const trials = []
  for (const enabled of [0, 1]) {
    await boot({
      enabled: false,
      adventureFixture: 'advanced-class-progression',
      artifactLanguage: 'en',
      adventureSeed: 15,
      adventureChoices: [
        [0, 0],
        [71, enabled],
      ],
    })
    const before = await heroSheet(context)
    const notices = await promoteThroughBattle(context)
    const after = await heroSheet(context)
    const mastered = after.skills.filter((skill) =>
      ['Master', 'Grandmaster'].includes(skill.mastery),
    )
    assert.ok(after.level > before.level)
    assert.equal(mastered.length > 0, Boolean(enabled))
    if (enabled) {
      assert.match(after.className, /^(Master|Grandmaster) Warrior$/)
      assert.ok(mastered.some((skill) => skill.mastery === 'Grandmaster'))
      const bytes = await save()
      await page().close()
      await boot({ save: bytes, enabled: false, artifactLanguage: 'en' })
      assert.deepEqual((await heroSheet(context)).skills, after.skills)
    }

    trials.push({
      enabled,
      before: before.level,
      after: after.level,
      mastered,
      notices,
    })
    await page().close()
  }

  report.scenarios.push({ advancedClassProgression: trials })
}
