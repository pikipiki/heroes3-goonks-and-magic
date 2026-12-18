import assert from 'node:assert/strict'

export async function testHenchmanLoss({
  boot,
  sheet,
  state,
  command,
  wait,
  startBattle,
  resolve,
  page,
  report,
}) {
  await boot({
    companionChoice: 1,
    adventureFixture: 'commander-sanctuary',
    henchmanType: 'core:peasant',
    stackExperience: 300,
  })
  const before = await sheet()
  assert.equal(before.henchman.alive, true)
  assert.equal(before.henchman.stackExperience, 300)
  await command(63)
  await wait(() => goonkMobileState.mode === 'map')
  await startBattle()
  await wait(() => goonkMobileState.canUseMagic)
  await command(14, 0)
  await wait(() => goonkMobileState.mode === 'spellbook')
  await command(49, 26)
  await wait(
    () =>
      goonkMobileState.spellTargeting ||
      goonkMobileState.dialogKind === 'battle-result',
  )
  if ((await state()).spellTargeting) {
    const target = (await state()).battleCells.find((cell) => cell.spellTarget)
    assert(target)
    await command(14, 3, target.hex)
  }
  await wait(() => goonkMobileState.dialogKind === 'battle-result')
  assert.equal((await state()).battleResult.won, true)
  await resolve()
  const after = await sheet()
  assert(after.experience > before.experience)
  assert.equal(after.henchman.alive, false)
  assert.equal(after.henchman.experience, before.henchman.experience)
  assert.equal(after.henchman.stackExperience, 0)

  report.scenarios.push({
    victoriousHero: true,
    companionExperience: after.henchman.experience,
    companionStackExperience: after.henchman.stackExperience,
  })
  await page().close()
}
