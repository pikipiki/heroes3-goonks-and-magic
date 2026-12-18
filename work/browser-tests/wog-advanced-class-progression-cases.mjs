import assert from 'node:assert/strict'

async function heroSheet({ command, state, wait }) {
  await command(55)
  await wait(() => goonkMobileState.mode === 'hero')
  const hero = (await state()).heroWindow
  await command(63)
  await wait(() => goonkMobileState.mode === 'map')
  return hero
}

async function promoteThroughBattle({
  approachEnemy,
  command,
  page,
  state,
  wait,
}) {
  await approachEnemy()
  await wait(() => goonkMobileState.mode === 'battle')
  await command(15)
  await wait(() => goonkMobileState.canAutoCombat)
  await command(44, 1)
  await wait(() => goonkMobileState.mode === 'dialog')
  const announcements = []
  for (let attempt = 0; attempt < 40; attempt++) {
    const current = await state()
    if (current.mode === 'map' && current.turn) return announcements
    if (current.mode === 'dialog') {
      const dialog = current.dialogPresentation
      const token = JSON.stringify([
        current.dialogKind,
        dialog?.title,
        dialog?.queryId,
        dialog?.lines,
      ])
      if (dialog?.lines?.length) announcements.push(...dialog.lines)
      const preferred =
        dialog?.choices?.findIndex(
          (choice) => choice.selectable && /Grandmaster/.test(choice.label),
        ) ?? -1
      const skill =
        preferred >= 0
          ? preferred
          : (dialog?.choices?.findIndex((choice) => choice.selectable) ?? -1)
      if (skill >= 0)
        await page().locator(`[data-dialog-choice="${skill}"]`).tap()
      if (await page().locator('[data-dialog-confirm]:visible').count())
        await page().locator('[data-dialog-confirm]:visible').tap()
      else
        await page().evaluate(() => {
          if (goonkMobileState.mode === 'dialog')
            Module._vcmiMobileCommand(1, 0, 0, 0, 0, 0)
        })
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

export async function testAdvancedClassProgression(context) {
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
