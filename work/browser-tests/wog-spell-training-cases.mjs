import assert from 'node:assert/strict'

async function readSpellbook({ command, page, state, wait }) {
  await command(55)
  await wait(() => goonkMobileState.mode === 'hero')
  await page().locator('[data-hero-slot="17"]').tap()
  await wait(() => goonkMobileState.mode === 'spellbook')
  await page().locator('[data-spell-context="1"]').tap()
  await wait(() => goonkMobileState.spellbook?.combatSpells)
  const spell = (await state()).spellbook.spells.find(
    (entry) => entry.id === 15,
  )
  assert.ok(spell)
  await page()
    .locator('[data-close-book]:visible, [data-ui-rail-close]:visible')
    .tap()
  await wait(() => goonkMobileState.mode === 'hero')
  await command(63)
  await wait(() => goonkMobileState.mode === 'map')
  return spell.description
}

async function winWithMagicArrow(context) {
  const { approachEnemy, command, page, resolve, state, wait } = context
  await approachEnemy()
  await wait(() => goonkMobileState.mode === 'battle')
  await command(15)
  await wait(
    () => goonkMobileState.canAct && goonkMobileState.battleUnits?.length,
  )
  const target = (await state()).battleUnits.find((unit) => unit.enemy)
  assert.ok(target)
  await command(14, 0)
  await wait(() => goonkMobileState.mode === 'spellbook')
  await page().locator('[data-spell="15"]').tap()
  await page().locator('[data-cast-spell]').tap()
  await wait(() => goonkMobileState.selectedSpellId === 15)
  await command(14, 3, target.occupied[0])
  await wait(
    () =>
      goonkMobileState.mode !== 'battle' ||
      !goonkMobileState.battleUnits?.some(
        (unit) => unit.enemy && unit.count > 0,
      ),
  )
  await resolve()
}

export async function testSpellTraining(context) {
  const { boot, page, report, save } = context
  for (const active of [0, 1]) {
    const options = {
      enabled: false,
      adventureFixture: 'spell-training',
      adventureSeed: 15,
      adventureChoices: [
        [0, 0],
        [72, active],
      ],
      enemyType: 'core:peasant',
      enemyCount: 1,
      artifactLanguage: 'en',
    }
    await boot(options)
    const before = await readSpellbook(context)
    await winWithMagicArrow(context)
    const after = await readSpellbook(context)
    if (active) {
      assert.match(before, /Combat casts: 0/)
      assert.match(after, /Combat casts: 1\. Training adds 1% damage/)
      const bytes = await save()
      await page().close()
      await boot({ save: bytes, artifactLanguage: 'en' })
      assert.equal(await readSpellbook(context), after)
    } else {
      assert.doesNotMatch(before, /Combat casts/)
      assert.equal(after, before)
    }
    report.scenarios.push({ spellTraining: Boolean(active), before, after })
    await page().close()
  }
}
