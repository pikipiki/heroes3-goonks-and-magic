import { orderCodes } from '../../src/browser/engine/order-codes.mts'
import assert from 'node:assert/strict'

import type {
  ArtifactHero,
  ArtifactSelection,
  ArtifactScenario,
  ArtifactFrame,
} from './wog-commander-cases.types.mts'

declare const goonkMobileState: ArtifactFrame

const weaponSlot = 3

function rank(hero: ArtifactHero, skill: string): number {
  const mastery = hero.skills.find((row) => row.name === skill)?.mastery
  const ranks: readonly (string | undefined)[] = ['Basic', 'Advanced', 'Expert']

  return ranks.indexOf(mastery) + 1
}

async function selectArtifact({
  slot,
  command,
  wait,
}: ArtifactSelection): Promise<void> {
  await command(orderCodes.pressArtifact, slot)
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
}: ArtifactScenario): Promise<void> {
  for (const [enabled, expert] of [
    [0, false],
    [1, false],
    [1, true],
  ] satisfies [number, boolean][]) {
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
    const heldWeapon = held.slots.find((item) => item.slot === weaponSlot)
    if (heldWeapon === undefined) {
      throw new Error('Missing weapon slot')
    }

    assert.equal(heldWeapon.allowed, Boolean(enabled))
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
    if (skill === undefined) {
      throw new Error('Missing hero skill')
    }

    const expectedAttack = before.primarySkills[0] + 5 + Number(roll[1])
    await command(orderCodes.pressArtifact, weaponSlot)
    await wait(
      (expected) => goonkMobileState.heroWindow?.primarySkills[0] === expected,
      expectedAttack,
    )
    const wearing = (await state()).heroWindow
    const wearingWeapon = wearing.slots.find((item) => item.slot === weaponSlot)
    if (wearingWeapon === undefined) {
      throw new Error('Missing weapon slot')
    }

    assert.equal(wearingWeapon.name, 'Axe of Smashing')
    assert.equal(rank(wearing, skill), rank(before, skill) + 1)

    await selectArtifact({ slot: weaponSlot, command, wait })
    await command(orderCodes.pressArtifact, axe.slot)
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
