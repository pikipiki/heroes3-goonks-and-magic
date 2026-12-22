import assert from 'node:assert/strict'

const archer = {
  id: 2,
  stackId: 12,
  name: 'Archer',
  count: 15,
  x: 230,
  y: 240,
  health: 10,
}
const goblin = {
  id: 54,
  stackId: 21,
  name: 'Goblin',
  count: 8,
  x: 450,
  y: 366,
  health: 5,
  enemy: true,
}

const cameraBattle = {
  mode: 'battle',
  round: 1,
  turn: false,
  battleReady: true,
  battleUnits: [archer, goblin],
  battleCells: [],
}

export const battleCameraScreenCases = [['battle-camera-switch', cameraBattle]]

async function installBattleCameraFrame(page) {
  await page.locator('#mobile-app').waitFor({ state: 'attached' })
  await page.evaluate((battleState) => {
    if (window.goonkMobileState?.mode !== 'battle')
      window.dispatchEvent(
        new CustomEvent('goonk-state', { detail: battleState }),
      )
    const makeCanvas = (width, height) => {
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      return canvas
    }
    const ground = makeCanvas(800, 600)
    const groundContext = ground.getContext('2d')
    groundContext.fillStyle = '#455137'
    groundContext.fillRect(0, 0, 800, 600)
    groundContext.fillStyle = '#815842'
    groundContext.fillRect(330, 0, 140, 600)
    const atlas = makeCanvas(256, 128)
    const sprites = atlas.getContext('2d')
    sprites.fillStyle = '#d4c782'
    sprites.fillRect(34, 20, 54, 80)
    sprites.fillStyle = '#917445'
    sprites.fillRect(164, 40, 54, 60)
    const units = window.goonkMobileState.battleUnits
    window.goonkBattlePlanes = { ground }
    window.goonkBattleAtlas = atlas
    window.goonkBattleAtlasIds = new Map(
      units.map((unit, index) => [unit.stackId, index]),
    )
    window.goonkBattleSpriteBounds = units.map((unit) => ({
      stackId: unit.stackId,
      x: unit.x - 24,
      y: unit.y - 36,
      w: 48,
      h: 72,
      renderX: unit.x,
      renderY: unit.y,
    }))
  }, cameraBattle)
}

export async function assertBattleCameraScreen(page, screen, language) {
  assert.equal(screen, 'battle-camera-switch')
  const viewport = page.viewportSize()
  const landscape = viewport.width > viewport.height
  if (landscape) {
    await page.setViewportSize({
      width: viewport.height,
      height: viewport.width,
    })
  }
  await page.evaluate(() => document.fonts.ready.then(() => undefined))
  await page
    .getByText(language === 'fr' ? 'Vue verticale' : 'Vertical view')
    .first()
    .waitFor({ state: 'attached' })
  await installBattleCameraFrame(page)
  const camera = page.locator('.battle-view')
  await camera
    .filter({ hasText: language === 'fr' ? 'Vue verticale' : 'Vertical view' })
    .press('Enter')
  await page.locator('#mobile-app[data-vertical-battle=true]').waitFor()

  await page.waitForFunction(
    () => {
      const canvas = document.querySelector('#mobile-scene')
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 2)
      if (
        canvas.width !== Math.round(canvas.clientWidth * pixelRatio) ||
        canvas.height !== Math.round(canvas.clientHeight * pixelRatio)
      )
        return false
      const center = canvas
        .getContext('2d')
        .getImageData(
          Math.round(canvas.width / 2),
          Math.round(canvas.height / 2),
          1,
          1,
        ).data
      return center[0] === 129 && center[1] === 88 && center[2] === 66
    },
    null,
    { timeout: 5000 },
  )
  if (landscape) await page.setViewportSize(viewport)
  await page
    .locator(`#mobile-app[data-vertical-battle=${!landscape}]`)
    .waitFor()
  await page.evaluate(() => document.activeElement?.blur())
  assert.deepEqual(
    await page.evaluate(() =>
      window.calls.filter(([command]) => command === 95).map((call) => call[1]),
    ),
    landscape ? [1, 0] : [1],
  )
}
