import assert from 'node:assert/strict'
import { resumeAutosave } from './saved-game-actions.mts'

export async function centerMapTile(page, tileX, tileY) {
  await page.waitForFunction(() => goonkMobileState.mapOverview?.view)
  await page.evaluate(
    ({ tileX, tileY }) => {
      const { rect, width, height } = goonkMobileState.mapOverview
      Module._vcmiMobilePointer(
        rect.x + Math.round((tileX * rect.w) / width),
        rect.y + Math.round((tileY * rect.h) / height),
        5,
      )
    },
    { tileX, tileY },
  )
  const ready = await page.waitForFunction(
    ({ tileX, tileY }) => {
      const overview = goonkMobileState.mapOverview
      if (!overview?.view || !overview.viewport) return false
      const { view, viewport } = overview
      const expectedEdge = (tile, length) =>
        Math.floor((tile * 32 + 16 - Math.floor(length / 2)) / 32)
      return (
        viewport.x === expectedEdge(tileX, view.w) &&
        viewport.y === expectedEdge(tileY, view.h) &&
        view
      )
    },
    { tileX, tileY },
  )
  const area = await ready.jsonValue()
  await ready.dispose()
  return area
}

export async function mapTile(page, tileX, tileY, action) {
  const area = await centerMapTile(page, tileX, tileY)
  await page.evaluate(
    ({ area, action }) =>
      Module._vcmiMobilePointer(
        area.x + Math.floor(area.w / 2),
        area.y + Math.floor(area.h / 2),
        action,
      ),
    { area, action },
  )
}

export async function advanceDay(page, command, targetDay) {
  await command(page, 3)
  const notices = []
  for (let count = 0; count < 10; ++count) {
    const snapshot = await page.waitForFunction((day) => {
      const state = window.goonkMobileState
      if (state?.day < day) return false
      if (state?.mode === 'dialog' && state.dialogPresentation) {
        return {
          text: state.dialogPresentation.lines?.join(' ') ?? '',
          token: state.windowToken,
        }
      }
      return state?.mode === 'map' && state.turn ? { ready: true } : false
    }, targetDay)
    const status = await snapshot.jsonValue()
    await snapshot.dispose()
    if (status.ready) return notices
    notices.push(status.text)
    await page
      .locator('.dialog-presentation:visible [data-dialog-confirm]')
      .tap()
    await page.waitForFunction(({ text, token }) => {
      const state = window.goonkMobileState
      return (
        state?.windowToken !== token ||
        state?.dialogPresentation?.lines?.join(' ') !== text
      )
    }, status)
  }
  throw new Error(`Turn ${targetDay} did not finish starting`)
}

export async function reloadAtDay(page, command, day, save) {
  await page.reload()
  await page.waitForFunction(
    () =>
      window.goonkMobileState?.mode === 'menu' &&
      window.goonkSessionRecovery?.phase === 'done',
    null,
    { timeout: Number(process.env.GOONK_STARTUP_TIMEOUT ?? 240_000) },
  )
  await page.evaluate((encoded) => {
    const directory = '/home/web_user/.local/share/vcmi/Saves'
    Module.FS.mkdirTree(directory)
    Module.FS.writeFile(
      `${directory}/Goonk-auto.vsgm1`,
      Uint8Array.from(atob(encoded), (byte) => byte.charCodeAt(0)),
    )
  }, save.toString('base64'))
  await command(page, 23)
  const selection = await page.waitForFunction(() => {
    if (goonkMobileState.mode !== 'load' || !goonkMobileState.lobbyReady)
      return false
    return goonkMobileState.maps?.find((row) =>
      /Goonk-auto/i.test(`${row.name} ${row.file}`),
    )
  })
  await selection.dispose()
  await resumeAutosave(page)
  await page.waitForFunction(
    (expectedDay) =>
      goonkMobileState.mode === 'map' &&
      goonkMobileState.turn &&
      goonkMobileState.day === expectedDay,
    day,
  )
}

export async function acknowledgeVictory(page, command, reportResult) {
  const victory = await page.waitForFunction(
    () =>
      goonkMobileState.dialogKind === 'battle-result' &&
      goonkMobileState.battleResult,
    undefined,
    { timeout: 120_000 },
  )
  const result = await victory.jsonValue()
  await victory.dispose()
  reportResult?.(result)
  assert.equal(result.won, true)
  await command(page, 1)
}

export async function finishBattle(
  page,
  command,
  expectedNotice = '',
  reportResult,
) {
  await acknowledgeVictory(page, command, reportResult)
  let pendingNotice = expectedNotice
  for (let count = 0; count < 6; ++count) {
    const snapshot = await page.waitForFunction((notice) => {
      const state = goonkMobileState
      if (state.mode === 'map' && state.turn && !notice)
        return { finished: true }
      if (state.mode === 'dialog' && state.dialogKind !== 'battle-result')
        return {
          noticed: state.dialogPresentation?.lines?.some((line) =>
            line.includes(notice),
          ),
          selection:
            state.dialogPresentation?.choices?.findIndex(
              ({ selectable }) => selectable,
            ) ?? -1,
          dialogId: state.dialogPresentation?.queryId ?? null,
          title: state.dialogPresentation?.title ?? null,
          token: state.windowToken,
        }
      return false
    }, pendingNotice)
    const status = await snapshot.jsonValue()
    await snapshot.dispose()
    if (status.finished) return
    if (status.selection >= 0) {
      await page
        .locator(
          `.dialog-presentation:visible [data-dialog-choice="${status.selection}"]`,
        )
        .tap()
    }
    await command(page, 1)
    if (status.noticed) pendingNotice = ''
    await page.waitForFunction(({ dialogId, title, token }) => {
      const state = goonkMobileState
      return (
        state.mode !== 'dialog' ||
        state.windowToken !== token ||
        (state.dialogPresentation?.queryId ?? null) !== dialogId ||
        (state.dialogPresentation?.title ?? null) !== title
      )
    }, status)
  }
  throw new Error('Battle rewards did not settle')
}

export function waitForMap(page, timeout) {
  return page.waitForFunction(
    () =>
      window.goonkMobileState?.mode === 'map' && window.goonkMobileState.turn,
    null,
    { timeout },
  )
}

export async function expectDialog(page, pattern) {
  const dialog = page.locator('.dialog-presentation:visible')
  await dialog.getByText(pattern).first().waitFor({ state: 'visible' })
  return dialog
}

export function cancelDialog(page) {
  return page
    .locator(
      '[data-ui-rail-close]:visible, .dialog-presentation [data-ui-header-close]:visible, .dialog-presentation [data-dialog-cancel]:visible',
    )
    .first()
    .tap()
}
