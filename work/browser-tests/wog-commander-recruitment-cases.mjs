import assert from 'node:assert/strict'
import { revealNativeAction } from './commander-recruitment-action.mts'

const guardian = /temple guardian|gardien du temple/i

async function chooseGuardian(dialog, choices) {
  const choice = choices.findIndex((entry) => guardian.test(entry.label))
  assert(choice >= 0)
  await dialog.locator(`[data-dialog-choice="${choice}"]`).tap()
  await dialog.locator('[data-dialog-confirm]').tap()
}

async function openRecruitment(page, wait, title) {
  const action = await revealNativeAction(page, '[data-ui=hire-commander]')
  await action.tap()
  await wait(
    (heading) =>
      goonkMobileState.dialogPresentation?.lines?.some((line) =>
        line.toLowerCase().includes(heading),
      ),
    title,
  )
}

export async function testCommanderRecruitment({
  boot,
  sheet,
  state,
  command,
  wait,
  page,
  report,
}) {
  const language =
    process.env.COMMANDER_RECRUITMENT_LANGUAGE === 'fr' ? 'fr' : 'en'
  const title = language === 'fr' ? 'engager un commandant' : 'hire a commander'
  const close = language === 'fr' ? 'Fermer' : 'Close'
  for (const enabled of [0, 1]) {
    await boot({
      enabled: false,
      inTown: true,
      adventureChoices: [
        [0, 1],
        [51, 1],
        [52, enabled],
      ],
      artifactLanguage: language,
    })
    await command(5, 0)
    await wait(() => goonkMobileState.mode === 'town')
    if (!enabled) {
      assert.equal((await state()).townCommanderRecruitment, undefined)
      report.scenarios.push({ enabled: false, recruitmentOffered: false })
      await page().close()
      continue
    }

    const balance = (await state()).resources[6]
    const dialog = page().locator('.dialog-presentation')
    await openRecruitment(page(), wait, title)
    await dialog.getByRole('button', { name: close, exact: true }).tap()
    await wait(() => goonkMobileState.mode === 'town')
    assert.equal((await state()).resources[6], balance)

    await page().setViewportSize({ width: 390, height: 844 })
    await openRecruitment(page(), wait, title)
    await chooseGuardian(dialog, (await state()).dialogPresentation.choices)
    await wait(
      (gold) =>
        goonkMobileState.mode === 'town' &&
        goonkMobileState.resources[6] === gold,
      balance - 1000,
    )
    await command(0)
    await wait(() => goonkMobileState.mode === 'map')
    await sheet()
    await command(85)
    await wait(() => goonkMobileState.dialogPresentation?.commanderTree)
    const { unit, commanderTree } = (await state()).dialogPresentation
    assert.match(unit.name, guardian)
    const innate = commanderTree.abilities.filter((ability) => ability.learned)
    assert.deepEqual(
      innate.map((ability) => ability.id),
      [103],
    )
    report.scenarios.push({
      enabled: true,
      cancelKeptGold: true,
      cost: 1000,
      commander: unit.name,
      language,
    })
    await page().close()
  }
}
