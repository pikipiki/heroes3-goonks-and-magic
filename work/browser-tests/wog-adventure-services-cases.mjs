import assert from 'node:assert/strict'

async function openArmy({ command, wait, state }) {
  await command(55)
  await wait(() => goonkMobileState.mode === 'hero')
  return (await state()).armies[0].slots.filter((slot) => slot?.count)
}

async function expectText({ wait }, fragment) {
  await wait(
    (part) =>
      goonkMobileState.dialogPresentation?.lines?.join(' ').includes(part),
    fragment,
    20000,
  )
}

async function choose({ page, state }, predicate) {
  const result = await state()
  const choice = result.dialogPresentation.choices.findIndex(
    (entry, index) => entry.selectable && predicate(entry, index),
  )
  assert(choice >= 0, JSON.stringify(result.dialogPresentation))
  await page().locator(`[data-dialog-choice="${choice}"]`).tap()
  await page().locator('[data-dialog-confirm]').tap()
}

async function testDwelling(context) {
  const { boot, page, approachEnemy, state, wait, report } = context
  const settings = {
    enabled: false,
    adventureFixture: 'mysterious-dwelling',
    artifactLanguage: 'en',
  }
  await boot({ ...settings, adventureChoices: [[55, 0]] })
  await approachEnemy(2)
  await wait(() => goonkMobileState.mode === 'map' && !goonkMobileState.hasPath)
  const initial = await openArmy(context)
  assert.deepEqual(
    initial.map(({ key, count }) => ({ key, count })),
    [{ key: 'core:peasant', count: 29 }],
  )
  await page().close()

  await boot({ ...settings, adventureChoices: [[55, 1]] })
  const before = (await state()).resources[6]
  await approachEnemy(2)
  await expectText(context, 'Replace your entire army')
  const offer = (await state()).dialogPresentation.lines.join(' ')
  const price = Number(offer.match(/for (\d+) gold/)[1])
  await page().locator('[data-dialog-confirm]').tap()
  await wait(() => goonkMobileState.mode === 'map')
  assert.equal((await state()).resources[6], before - price)
  const after = await openArmy(context)
  assert.equal(after.length, 7)
  assert(
    after.every((stack) => stack.key !== 'core:peasant' && stack.count > 0),
  )
  report.scenarios.push({ dwellingStacks: after.length, price })
  await page().close()
}

async function testAltar(context) {
  const { boot, page, approachEnemy, report } = context
  await boot({
    enabled: false,
    adventureFixture: 'transformation-altar',
    adventureChoices: [[54, 1]],
    artifactLanguage: 'en',
  })
  await approachEnemy(2)
  await expectText(context, 'Choose how much mana')
  await choose(context, () => true)
  await expectText(context, 'Choose the faction')
  await choose(context, (choice) => /skeleton/i.test(JSON.stringify(choice)))
  await expectText(context, 'The altar transformed your troops')
  await page().locator('[data-dialog-confirm]').tap()
  const after = await openArmy(context)
  assert.deepEqual(
    after.map(({ key, count }) => ({ key, count })),
    [{ key: 'core:skeleton', count: 29 }],
  )
  report.scenarios.push({ transformed: after[0].key, count: after[0].count })
  await page().close()
}

export async function testAdventureServices(context) {
  await testDwelling(context)
  await testAltar(context)
  await testFreelancers(context)
  await testGeneratedAltar(context)
}

async function reachTurn({ state, page, command }, heroName, day) {
  for (let attempt = 0; attempt < 120; attempt += 1) {
    const current = await state()
    if (
      current.mode === 'map' &&
      current.turn &&
      current.day === day &&
      current.heroName === heroName
    ) {
      return
    }
    assert.notEqual(
      current.mode,
      'battle',
      `Attack before ${heroName}'s turn on day ${day}`,
    )
    if (current.mode === 'dialog') await command(1)
    await page().waitForTimeout(100)
  }
  assert.fail(`Missing ${heroName}'s turn on day ${day}`)
}

async function testFreelancers(context) {
  const { boot, page, approachEnemy, command, state } = context
  await boot({
    enabled: false,
    adventureFixture: 'freelancers-guild',
    adventureChoices: [[56, 1]],
    artifactLanguage: 'en',
    enemyHero: true,
    expectedDialog: 'any',
  })
  await reachTurn(context, 'Christian', 1)
  await approachEnemy(2)
  await expectText(context, 'Sell troops or hire')
  await choose(context, (_option, index) => index === 1)
  await expectText(context, 'Choose a company')
  const stock = (await state()).dialogPresentation.choices
  assert.equal(stock.filter((choice) => choice.selectable).length, 6)
  await choose(context, () => true)
  await expectText(context, 'Choose an enemy hero')
  await choose(context, (option) => /orrin/i.test(JSON.stringify(option)))
  await expectText(context, 'Hire this company for')
  const offer = (await state()).dialogPresentation.lines.join(' ')
  const price = Number(offer.match(/for (\d+) gold/)[1])
  const before = (await state()).resources[6]
  await page().locator('[data-dialog-confirm]').tap()
  await expectText(context, 'The company has set up camp')
  await page().locator('[data-dialog-confirm]').tap()
  await reachTurn(context, 'Christian', 1)
  assert.equal((await state()).resources[6], before - price)

  for (const [hero, day] of [
    ['Orrin', 1],
    ['Christian', 2],
    ['Orrin', 2],
    ['Christian', 3],
    ['Orrin', 3],
    ['Christian', 4],
  ]) {
    await command(3)
    await reachTurn(context, hero, day)
  }
  await fightFreelancers(context, { price, company: stock[0] })
}

async function fightFreelancers(context, { price, company }) {
  const { page, state, command, wait, report } = context
  await command(3)
  await wait(
    () =>
      goonkMobileState.mode === 'battle' ||
      goonkMobileState.dialogPresentation?.lines?.some((line) =>
        line.includes('Player has been attacked'),
      ),
    null,
    15000,
  )
  if ((await state()).mode === 'dialog') {
    await page().locator('[data-dialog-confirm]').tap()
  }
  await wait(() => goonkMobileState.mode === 'battle', null, 15000)
  assert.equal((await state()).day, 4)
  await command(15)
  await wait(() =>
    goonkMobileState.battleUnits?.some(
      (unit) => !unit.enemy && unit.key === 'core:archangel',
    ),
  )
  const targets = (await state()).battleUnits.filter((unit) => unit.enemy)
  assert(company.creatureKey)
  assert(Number.isInteger(company.count) && company.count > 0)
  assert(targets.every((unit) => unit.key === company.creatureKey))
  assert.equal(
    targets.reduce((total, unit) => total + unit.count, 0),
    company.count,
  )
  if (!(await state()).autoCombat) await command(44, 1)
  for (let attempt = 0; attempt < 150; attempt += 1) {
    const current = await state()
    if (current.mode !== 'battle') {
      await reachTurn(context, 'Orrin', 4)
      report.scenarios.push({
        hiredOn: 1,
        attackedOn: 4,
        price,
        target: 'Orrin',
        company: company.label,
      })
      await page().close()
      return
    }
    await page().waitForTimeout(100)
  }
  assert.fail('Freelancer battle did not settle')
}

export async function testGeneratedAltar({
  boot,
  page,
  state,
  command,
  wait,
  report,
}) {
  await boot({
    enabled: false,
    adventureFixture: 'generated-altar',
    adventureChoices: [[54, 1]],
    artifactLanguage: 'en',
  })
  const { rect, width, height, viewport } = (await state()).mapOverview
  const previousY = viewport.y
  await page().evaluate(
    ({ x: targetX, y: targetY }) =>
      Module._vcmiMobilePointer(targetX, targetY, 5),
    {
      x: Math.floor(rect.x + (16 * rect.w) / width),
      y: Math.floor(rect.y + (14 * rect.h) / height),
    },
  )
  await wait(
    (prior) => goonkMobileState.mapOverview?.viewport.y !== prior,
    previousY,
    15000,
  )
  const { view } = (await state()).mapOverview
  await page().evaluate(
    ({ x: targetX, y: targetY }) =>
      Module._vcmiMobilePointer(targetX, targetY, 1),
    { x: view.x + Math.floor(view.w / 2), y: view.y + Math.floor(view.h / 2) },
  )
  await wait(
    () => goonkMobileState.hasPath || goonkMobileState.mode === 'dialog',
    null,
    15000,
  )
  if ((await state()).hasPath) await command(2)
  await expectText({ wait }, 'Choose how much mana')
  report.scenarios.push({ generatedAltar: true, day: (await state()).day })
  await page().close()
}
