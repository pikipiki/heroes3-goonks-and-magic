import assert from 'node:assert/strict'

export async function testAdventureRules({
  boot,
  page,
  wait,
  state,
  sheet,
  approachEnemy,
  command,
  report,
  save,
}) {
  for (const enabled of [false, true]) {
    const value = Number(enabled)
    const options = {
      enabled: false,
      adventureChoices: [
        [37, value],
        [40, value],
        [42, value],
      ],
      viewport: enabled
        ? { width: 390, height: 844 }
        : { width: 844, height: 390 },
      artifactLanguage: enabled ? 'fr' : 'en',
      enemyCount: 20,
      enemyType: 'core:archer',
    }
    await boot(options)
    let hero = await sheet()
    assert.equal(hero.level, enabled ? 5 : 1)
    assert.equal(hero.experience, enabled ? 5000 : 0)
    await command(63)
    await wait(() => goonkMobileState.mode === 'map')

    if (enabled) {
      const bytes = await save()
      await page().close()
      await boot({ ...options, save: bytes })
      hero = await sheet()
      assert.equal(hero.level, 5)
      assert.equal(hero.experience, 5000)
      await command(63)
      await wait(() => goonkMobileState.mode === 'map')
    }

    await approachEnemy()
    await wait(() => goonkMobileState.mode === 'battle')
    await command(15)
    await wait(() => goonkMobileState.battleUnits?.some((unit) => unit.enemy))
    const guards = (await state()).battleUnits.filter(
      (unit) => unit.enemy && unit.key === 'core:archer',
    )
    const guardCount = (await state()).battleUnits
      .filter((unit) => unit.enemy && unit.armySlot >= 0)
      .reduce((total, unit) => total + unit.count, 0)
    assert(guards.length > 0)
    if (enabled) {
      assert(guardCount >= 38 && guardCount <= 42)
      assert(guards.every((unit) => unit.maximumHealth === 15))
      assert(guards.every((unit) => unit.remainingShots === 9))
    } else {
      assert.equal(guardCount, 20)
      assert(guards.every((unit) => unit.maximumHealth === 10))
      assert(guards.every((unit) => unit.remainingShots === 12))
    }

    report.scenarios.push({
      enabled,
      guardCount,
      startingExperience: hero.experience,
    })
    await page().close()
  }

  await testExperiencedNeutrals({
    boot,
    page,
    wait,
    state,
    approachEnemy,
    command,
    report,
  })
}

async function testExperiencedNeutrals({
  boot,
  page,
  wait,
  state,
  approachEnemy,
  command,
  report,
}) {
  await boot({
    enabled: false,
    difficulty: 4,
    adventureChoices: [[41, 1]],
    enemyCount: 20,
    enemyType: 'core:archer',
  })
  for (const day of [2, 3, 4]) {
    await command(3)
    await wait(
      (expectedDay) =>
        goonkMobileState.day === expectedDay &&
        goonkMobileState.mode === 'map' &&
        goonkMobileState.turn,
      day,
    )
  }
  await approachEnemy()
  await wait(() => goonkMobileState.mode === 'battle')
  await command(15)
  await wait(() => goonkMobileState.battleUnits?.some((unit) => unit.enemy))
  const guards = (await state()).battleUnits.filter(
    (unit) => unit.enemy && unit.key === 'core:archer',
  )
  assert(guards.length > 0)
  assert(guards.every((unit) => unit.experienceRank === 1))
  assert(guards.every((unit) => unit.experiencePerUnit > 0))
  report.scenarios.push({ neutralRank: 1, day: 4, difficulty: 4 })
  await page().close()
}

export async function testAdventureEconomy({
  boot,
  page,
  wait,
  state,
  approachEnemy,
  command,
  report,
}) {
  await boot({
    enabled: false,
    adventureFixture: 'townless',
    adventureChoices: [[38, 1]],
  })
  for (const day of [2, 3, 4, 5, 6, 7, 8]) {
    await command(3)
    await wait(
      (expectedDay) =>
        goonkMobileState.day === expectedDay &&
        ['map', 'dialog'].includes(goonkMobileState.mode) &&
        goonkMobileState.turn,
      day,
    )
    if ((await state()).mode === 'dialog') {
      assert.match(
        (await state()).dialogPresentation.lines.join(' '),
        /week|semaine/i,
      )
      await command(1)
      await wait(() => goonkMobileState.mode === 'map' && goonkMobileState.turn)
    }
  }
  assert.equal(((await state()).towns ?? []).length, 0)
  report.scenarios.push({ survivedWithoutTowns: true, day: 8 })
  await page().close()

  await boot({
    enabled: false,
    adventureFixture: 'diplomacy',
    artifactLanguage: 'en',
    adventureChoices: [[39, 1]],
    enemyType: 'core:archer',
    enemyCount: 2,
  })
  const before = (await state()).resources[6]
  await approachEnemy()
  await wait(() => goonkMobileState.mode === 'dialog')
  assert.match((await state()).dialogPresentation.lines.join(' '), /gold/i)
  await page().locator('[data-dialog-confirm]').tap()
  await wait(() => goonkMobileState.mode === 'map' && goonkMobileState.turn)
  const paid = before - (await state()).resources[6]
  assert.equal(paid, 200)
  report.scenarios.push({ paidNeutralJoining: paid })
  await page().close()

  await boot({
    enabled: false,
    adventureFixture: 'upgrade',
    adventureChoices: [[43, 1]],
  })
  await command(5, 0)
  await wait(() => goonkMobileState.mode === 'town')
  const army = (await state()).armies.find((row) =>
    row.slots.some((slot) => slot?.key === 'core:gog'),
  )
  assert(army)
  await command(
    41,
    army.id,
    army.slots.findIndex((slot) => slot?.key === 'core:gog'),
  )
  await wait(() => goonkMobileState.mode === 'creature')
  const upgrade = (await state()).creatureUpgrades.find(
    (entry) => entry.key === 'core:magog',
  )
  assert(upgrade?.affordable)
  await page().locator(`[data-upgrade="${upgrade.id}"]`).tap()
  await wait(() => goonkMobileState.creatureUnit?.key === 'core:magog')
  assert.equal((await state()).creatureUnit.count, 2)
  report.scenarios.push({ crossFactionUpgrade: 'core:magog' })
  await page().close()
}
