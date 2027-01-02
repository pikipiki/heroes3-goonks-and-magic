import assert from 'node:assert/strict'

async function openHero({ command, state, wait }) {
  await command(55)
  await wait(() => goonkMobileState.mode === 'hero')
  const hero = (await state()).heroWindow
  await command(63)
  await wait(() => goonkMobileState.mode === 'map')
  return hero
}

async function endDay({ command, state, wait, page }) {
  const day = (await state()).day + 1
  await command(3)
  for (;;) {
    await wait(
      (nextDay) =>
        goonkMobileState.mode === 'battle' ||
        (goonkMobileState.day === nextDay &&
          ((goonkMobileState.mode === 'map' && goonkMobileState.turn) ||
            goonkMobileState.mode === 'dialog')),
      day,
      12000,
    )
    const snapshot = await state()
    if (snapshot.mode === 'map') return
    assert.equal(
      snapshot.mode,
      'dialog',
      'The weekly-economy fixture must stay out of combat',
    )
    await page().evaluate(() => {
      if (goonkMobileState.mode === 'dialog')
        Module._vcmiMobileCommand(1, 0, 0, 0, 0, 0)
    })
  }
}

async function testPathfinding(context) {
  const { boot, page, state, report } = context
  const movement = []
  for (const active of [0, 1]) {
    await boot({
      enabled: false,
      adventureFixture: 'enhanced-pathfinding',
      artifactLanguage: 'en',
      adventureChoices: [
        [0, 0],
        [61, active],
      ],
    })
    const hero = await openHero(context)
    const description = hero.skills.find(
      (entry) => entry.name === 'Pathfinding',
    ).description
    if (active) assert.match(description, /counts as speed 8/)
    await endDay(context)
    movement.push((await state()).movement)
    await page().close()
  }
  assert.deepEqual(movement, [1500, 1830])
  report.scenarios.push({ pathfinding: 'expert', movement })
}

async function testEstates(context) {
  const { boot, save, state, page, report } = context
  const dailyGold = []
  const weeklyResources = []
  let recurringResources
  for (const active of [0, 1]) {
    await boot({
      enabled: false,
      adventureFixture: 'enhanced-estates',
      artifactLanguage: 'en',
      adventureChoices: [
        [0, 0],
        [62, active],
      ],
    })
    const hero = await openHero(context)
    assert.equal(hero.level, 5)
    if (active) {
      const description = hero.skills.find(
        (entry) => entry.name === 'Estates',
      ).description
      assert.match(description, /15 gold per hero level/)
    }

    const initial = (await state()).resources[6]
    await endDay(context)
    dailyGold.push((await state()).resources[6] - initial)
    while ((await state()).day < 7) await endDay(context)
    const beforeWeek = (await state()).resources
    await endDay(context)
    weeklyResources.push(
      (await state()).resources
        .slice(0, 6)
        .map((count, index) => count - beforeWeek[index]),
    )
    if (active) {
      const beforeSave = await state()
      const checkpoint = await save()
      await page().close()
      await boot({ save: checkpoint, enabled: false, artifactLanguage: 'en' })
      assert.equal((await state()).day, beforeSave.day)
      assert.deepEqual((await state()).resources, beforeSave.resources)
      while ((await state()).day < 14) await endDay(context)
      const beforeNextWeek = (await state()).resources
      await endDay(context)
      recurringResources = (await state()).resources
        .slice(0, 6)
        .map((count, index) => count - beforeNextWeek[index])
    }
    await page().close()
  }
  assert.equal(dailyGold[1] - dailyGold[0], 75)
  const differences = weeklyResources[1].map(
    (count, index) => count - weeklyResources[0][index],
  )
  assert(differences.every((value) => value >= 0))
  const total = differences.reduce(
    (sum, count, index) => sum + count / (index === 0 || index === 2 ? 2 : 1),
    0,
  )
  assert(total >= 3 && total <= 6)
  assert.deepEqual(
    recurringResources.map((amount) => amount > 0),
    differences.map((amount) => amount > 0),
  )
  report.scenarios.push({
    estates: 'expert',
    dailyGold,
    weeklyResources,
    recurringResources,
  })
}

export async function testEnhancedSecondaryAdventure(context) {
  await testPathfinding(context)
  await testEstates(context)
  await testScholar(context)
}

async function spellsInBook({ command, page, state, wait }) {
  await command(55)
  await wait(() => goonkMobileState.mode === 'hero')
  await page().locator('[data-hero-slot="17"]').tap()
  await wait(() => goonkMobileState.mode === 'spellbook')
  await page()
    .getByRole('tab', { name: /^(?:Combat spells|Sorts de combat)$/ })
    .tap()
  await wait(() => goonkMobileState.spellbook?.combatSpells)
  const spells = ((await state()).spellbook.spells ?? []).map(
    (spell) => spell.id,
  )
  await page()
    .getByRole('button', { name: /^(?:Close|Fermer)$/ })
    .tap()
  await wait(() => goonkMobileState.mode === 'hero')
  await command(63)
  await wait(() => goonkMobileState.mode === 'map')
  return spells
}

async function testScholar(context) {
  const { boot, page, state, report } = context
  for (const active of [0, 1]) {
    await boot({
      enabled: false,
      adventureFixture: 'enhanced-scholar',
      adventureSeed: 15,
      artifactLanguage: 'en',
      adventureChoices: [
        [0, 0],
        [63, active],
      ],
    })
    const hero = await openHero(context)
    if (active) {
      const description = hero.skills.find(
        (entry) => entry.name === 'Scholar',
      ).description
      assert.match(description, /60% chance/)
    }
    assert.deepEqual(await spellsInBook(context), [])
    for (let week = 1; week <= 4; week++) {
      while ((await state()).day < week * 7 + 1) await endDay(context)
      const spells = await spellsInBook(context)
      if (spells.length || week === 4 || !active) {
        assert.deepEqual(spells, active ? [15] : [])
        report.scenarios.push({
          scholar: 'expert',
          enabled: Boolean(active),
          week: week + 1,
          spells,
        })
        break
      }
    }
    await page().close()
  }
}
