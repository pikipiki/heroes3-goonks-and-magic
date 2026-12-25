import assert from 'node:assert/strict'
import { compileErm } from '../../scripts/era-bridge/campaigns/parser.mjs'

async function readSpellbook({ command, page, state, wait }) {
  await command(55)
  await wait(() => goonkMobileState.mode === 'hero')
  await page().locator('[data-hero-slot="17"]').tap()
  await wait(() => goonkMobileState.mode === 'spellbook')
  await page()
    .getByRole('tab', { name: /^(?:Combat spells|Sorts de combat)$/ })
    .tap()
  await wait(() => goonkMobileState.spellbook?.combatSpells)
  const spell = (await state()).spellbook.spells.find(
    (entry) => entry.id === 15,
  )
  assert.ok(spell)
  await page()
    .getByRole('button', { name: /^(?:Close|Fermer)$/ })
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
  await page()
    .getByRole('button', {
      name: /^(?:Cast spell|Choose target|View spell|Lancer le sort|Choisir une cible|Voir le sort)/,
    })
    .tap()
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

export async function testAiSpellTraining(context) {
  const { boot, page, report, save, command, wait, approachEnemy, resolve } =
    context
  const source = Buffer.from('ZVSE\n!?GE2;\n!!HE0:O0;')
  const scriptProgram = compileErm(source, {
    source: 'Transfer the casting hero for spellbook inspection',
  })
  scriptProgram.originalMessages = ['ZVSE private native companion AI reward']
  await boot({
    enabled: false,
    scriptAI: true,
    enemyHero: true,
    scriptProgram,
    adventureFixture: 'ai-spell-training',
    adventureSeed: 15,
    adventureChoices: [
      [0, 0],
      [72, 1],
    ],
    artifactLanguage: 'en',
  })
  await approachEnemy()
  await wait(() => goonkMobileState.mode === 'battle')
  await command(15)
  await resolve()
  await command(3)
  await wait(
    () =>
      goonkMobileState.mode === 'map' &&
      goonkMobileState.turn &&
      goonkMobileState.heroes?.some((hero) => hero.name === 'Orrin'),
  )
  await command(4, 0)
  const description = await readSpellbook(context)
  assert.match(description, /Combat casts: 1\. Training adds [12]% damage/)
  const checkpoint = await save()
  await page().close()
  await boot({ save: checkpoint, artifactLanguage: 'en' })
  assert.equal(await readSpellbook(context), description)
  report.scenarios.push({ ai: 'Orrin', description })
  await page().close()
}
