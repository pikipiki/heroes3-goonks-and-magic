import assert from 'node:assert/strict'

const weaponSlot = 3

function rank(hero, skill) {
  const mastery = hero.skills.find((row) => row.name === skill)?.mastery
  return ['Basic', 'Advanced', 'Expert'].indexOf(mastery) + 1
}

async function selectArtifact({ slot, command, wait }) {
  await command(62, slot)
  await wait(
    () => goonkMobileState.heroWindow?.picked?.name === 'Axe of Smashing',
  )
}

export async function testCommanderArtifacts({
  boot,
  sheet,
  state,
  command,
  wait,
  page,
  report,
}) {
  for (const [enabled, expert] of [
    [0, false],
    [1, false],
    [1, true],
  ]) {
    await boot({
      enabled: false,
      adventureFixture: expert
        ? 'commander-artifact-expert'
        : 'commander-artifact',
      adventureChoices: [
        [0, 1],
        [53, enabled],
      ],
      artifactLanguage: 'en',
    })
    const before = await sheet()
    const axe = before.backpack.find((item) => item.name === 'Axe of Smashing')
    assert(axe)
    await selectArtifact({ slot: axe.slot, command, wait })
    const held = (await state()).heroWindow
    assert.equal(
      held.slots.find((item) => item.slot === weaponSlot).allowed,
      Boolean(enabled),
    )
    if (!enabled) {
      report.scenarios.push({ enabled: false, heroCanEquip: false })
      await page().close()
      continue
    }

    const roll = axe.description.match(
      /\+([1-5]) Attack(?: Skill)? for the hero/i,
    )
    const learned = axe.description.match(/\+1 rank in (.+?) for the hero/i)
    assert(roll && learned, axe.description)
    const skill = learned[1]
    const expectedAttack = before.primarySkills[0] + 5 + Number(roll[1])
    await command(62, weaponSlot)
    await wait(
      (expected) => goonkMobileState.heroWindow?.primarySkills[0] === expected,
      expectedAttack,
    )
    const wearing = (await state()).heroWindow
    assert.equal(
      wearing.slots.find((item) => item.slot === weaponSlot).name,
      'Axe of Smashing',
    )
    assert.equal(rank(wearing, skill), rank(before, skill) + 1)

    await selectArtifact({ slot: weaponSlot, command, wait })
    await command(62, axe.slot)
    await wait(
      (expected) => goonkMobileState.heroWindow?.primarySkills[0] === expected,
      before.primarySkills[0],
    )
    const removed = (await state()).heroWindow
    assert.equal(rank(removed, skill), expert ? 3 : rank(before, skill))
    report.scenarios.push({
      enabled: true,
      extraAttack: Number(roll[1]),
      skill,
      permanent: expert,
    })
    await page().close()
  }
}
