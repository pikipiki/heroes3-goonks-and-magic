import assert from 'node:assert/strict'
import { readCompletedNativeSave } from './native-save-completed.mjs'
import {
  nativeJsonField,
  nativeJsonSubtree,
} from './native-save-json-proof.mjs'
import {
  acknowledgeVictory,
  advanceDay,
  cancelDialog,
  mapTile,
  reloadAtDay,
  waitForMap,
} from './wog-four-lots-turns.mjs'

export async function installBountySeed(page, seed) {
  await page.addInitScript((gameSeed) => {
    let activeModule
    Object.defineProperty(window, 'Module', {
      configurable: true,
      get: () => activeModule,
      set: (module) => {
        activeModule = module
        let callMain = module.callMain
        Object.defineProperty(module, 'callMain', {
          configurable: true,
          set: (value) => {
            callMain = value
          },
          get:
            () =>
            (...args) => {
              const directory = '/home/web_user/.config/vcmi'
              module.FS.mkdirTree(directory)
              module.FS.writeFile(
                `${directory}/settings.json`,
                JSON.stringify({
                  general: { language: 'english' },
                  server: { seed: gameSeed },
                }),
              )
              return callMain.apply(module, args)
            },
        })
      },
    })
  }, seed)
}

async function awaitFirstBounty(page, command) {
  await waitForMap(page)
  const colors = await page.evaluate(() =>
    goonkMobileState.players.map(({ color }) => color),
  )
  const firstDay = await page.evaluate(() => goonkMobileState.day)
  for (let day = firstDay + 1; day <= 32; ++day) {
    const notices = await advanceDay(page, command, day)
    const notice = notices.find((text) => /Bounty Hunters.*Guild/.test(text))
    if (notice) {
      const reward = Math.ceil(day / 7) * 750
      assert.ok(day >= 8)
      assert.match(notice.replaceAll(/\s/g, ''), new RegExp(String(reward)))
      const newPlayer = await page.evaluate(
        (known) =>
          goonkMobileState.players.find(({ color }) => !known.includes(color)),
        colors,
      )
      assert.equal(newPlayer?.color, 2)
      assert.equal(newPlayer.human, false)
      return { day, reward, color: newPlayer.color }
    }
  }
  throw new Error('The seeded game produced no bounty notice by day 32')
}

export async function verifyBounty(page, command) {
  const { day, color } = await awaitFirstBounty(page, command)
  const save = await readCompletedNativeSave(page, (...args) =>
    command(page, ...args),
  )
  await reloadAtDay(page, command, day, save)
  const restored = await page.evaluate(
    (color) =>
      goonkMobileState.players.find((player) => player.color === color),
    color,
  )
  assert.equal(restored?.human, false)
  const afterResume = await advanceDay(page, command, day + 1)
  assert.ok(afterResume.every((text) => !/Bounty Hunters.*Guild/.test(text)))
  return day
}

async function chooseReward(page, command, recruit) {
  const dialog = page.locator('.dialog-presentation:visible')
  for (let pending = 0; pending < 12; ++pending) {
    const item = await page.waitForFunction(() => {
      const state = goonkMobileState
      return (
        state.dialogPresentation && {
          token: state.windowToken,
          dialog: state.dialogPresentation,
        }
      )
    })
    const { token, dialog: state } = await item.jsonValue()
    await item.dispose()
    if (state.lines?.some((line) => /Recruit the defeated outlaw/.test(line))) {
      if (recruit) await dialog.locator('[data-dialog-confirm]').tap()
      else await cancelDialog(page)
      await page.waitForFunction(
        (queryId) => goonkMobileState.dialogPresentation?.queryId !== queryId,
        state.queryId,
      )
      return
    }
    const selection =
      state.choices?.findIndex(({ selectable }) => selectable) ?? -1
    if (selection >= 0)
      await dialog.locator(`[data-dialog-choice="${selection}"]`).tap()
    await dialog.locator('[data-dialog-confirm]').tap()
    await page.waitForFunction(
      ({ token: previous, lines }) =>
        goonkMobileState.windowToken !== previous ||
        goonkMobileState.dialogPresentation?.lines?.join('\n') !== lines,
      { token, lines: state.lines?.join('\n') },
    )
  }
  throw new Error('The bandit reward did not appear after victory')
}

async function defeatBand(page, command, target, recruit) {
  await command(page, 6)
  await mapTile(page, target.x, target.y, 1)
  await page.waitForFunction(() => goonkMobileState.hasPath)
  assert.equal(await page.evaluate(() => goonkMobileState.pathTurns), 0)
  await command(page, 2)
  await page.waitForFunction(() => goonkMobileState.mode === 'battle')
  await command(page, 15)
  await page.waitForFunction(() => goonkMobileState.canAutoCombat)
  await command(page, 44, 1)
  await acknowledgeVictory(page, command)
  await chooseReward(page, command, recruit)
  for (let count = 0; count < 4; ++count) {
    const snapshot = await page.waitForFunction(() => {
      const state = goonkMobileState
      if (state.mode === 'map' && state.turn) return { finished: true }
      const summary = state.dialogPresentation
      return (
        summary && {
          text: summary.lines?.join(' ') ?? '',
          token: state.windowToken,
        }
      )
    })
    const result = await snapshot.jsonValue()
    await snapshot.dispose()
    if (result.finished) return
    assert.match(
      result.text,
      /paid your reward|banished from this land|bands have disbanded/,
    )
    await page
      .locator('.dialog-presentation:visible [data-dialog-confirm]')
      .tap()
    await page.waitForFunction(
      ({ token, text }) =>
        goonkMobileState.windowToken !== token ||
        goonkMobileState.dialogPresentation?.lines?.join(' ') !== text,
      result,
    )
  }
  throw new Error('Outlaw reward notices did not settle')
}

export async function verifyBountyReward(page, command) {
  const { day, reward } = await awaitFirstBounty(page, command)
  const save = await readCompletedNativeSave(page, (...args) =>
    command(page, ...args),
  )
  const { node } = nativeJsonSubtree(save, 'bountyHunting')
  const bands = nativeJsonField(node, 'bands').value
  assert.equal(bands.length, 1)
  const band = bands[0].node
  const target = {
    x: nativeJsonField(band, 'x').value,
    y: nativeJsonField(band, 'y').value,
  }
  assert.equal(nativeJsonField(band, 'reward').value, reward)
  const gold = () => page.evaluate(() => goonkMobileState.resources[6])
  const heroes = () => page.evaluate(() => goonkMobileState.heroes)
  const before = await gold()
  const existing = (await heroes()).map(({ id: heroId }) => heroId)
  await defeatBand(page, command, target, false)
  await page.waitForFunction(
    (expected) => goonkMobileState.resources[6] === expected,
    before + reward,
  )
  assert.equal((await heroes()).length, existing.length)

  await reloadAtDay(page, command, day, save)
  assert.equal(await gold(), before)
  await defeatBand(page, command, target, true)
  await page.waitForFunction(
    (expected) => goonkMobileState.heroes.length === expected,
    existing.length + 1,
  )
  assert.equal(await gold(), before)
  const roster = await heroes()
  const newHero = roster.find(({ id: heroId }) => !existing.includes(heroId))
  assert.equal(roster.length, existing.length + 1)
  assert.equal(newHero?.movement, 0)
}
