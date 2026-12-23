import assert from 'node:assert/strict'
import {
  assertInside,
  eventually,
  forEachBrowser,
  openEngineBridge,
  savedLanguage,
  visibleBox,
} from './engine-bridge-fixture.mjs'
import { landscapeScreens, sharedState } from './landscape-screens.mjs'

const landscapes = [
  { width: 716, height: 279 },
  { width: 844, height: 390 },
  { width: 568, height: 320 },
  { width: 1024, height: 768 },
  { width: 1180, height: 820 },
]
const portraits = [
  { width: 360, height: 659 },
  { width: 430, height: 932 },
]
const usualRailStart = 0.55

async function checkControl(control, size, message, scrolls) {
  if (scrolls) await control.scrollIntoViewIfNeeded()
  const box = await visibleBox(control, message)
  assertInside(box, { x: 0, y: 0, ...size }, message)
  assert(box.width >= 43 && box.height >= 43, 'Touch target ' + message)
  if (await control.isEnabled()) await control.tap({ trial: true })
  return box
}

async function checkLandscape(page, screen, size) {
  const message = `${screen.name} ${size.width}x${size.height}`
  const find = ([role, name]) => page.getByRole(role, { name, exact: true })
  for (const target of screen.right) {
    const box = await checkControl(
      find(target),
      size,
      message + target[1],
      screen.scrolling?.includes(target[1]),
    )
    assert(
      box.x >= size.width * (screen.railStart ?? usualRailStart),
      `${target[1]} stays in the right pane ${message} ${box.x}`,
    )
  }
  for (const target of screen.left ?? [])
    await checkControl(
      find(target),
      size,
      message + target[1],
      screen.scrolling?.includes(target[1]),
    )
  if (screen.title) {
    const box = await visibleBox(find(['heading', screen.title]), message)
    assert(box.x >= size.width / 2, 'The title stays on the right ' + message)
  }
}

async function checkScene(page, bridge, screen, size) {
  const heights = screen.scene.map((edge) => edge * size.height)
  for (const height of heights) {
    await bridge.clear()
    const row = Math.min(Math.max(height, 6), size.height - 6)
    await page.touchscreen.tap(size.width * 0.3, row)
    await eventually(
      () => bridge.pointers().length,
      (count) => count === 1,
      `The game answers at ${row} on ${screen.name} ${JSON.stringify(size)}`,
    )
  }
}

async function checkPortrait(page, screen, size) {
  const message = `${screen.name} ${size.width}x${size.height}`
  if (!screen.kingdom) return
  const list = page.getByRole('list', { name: 'Ressources du royaume' })
  const box = await visibleBox(list, message)
  assertInside(box, { x: 0, y: 0, width: size.width, height: 56 }, message)
}

async function openScreen(bridge, page, screen) {
  await bridge.replace({ ...sharedState, ...screen.state })
  const [role, name] = screen.right[0]
  await page.getByRole(role, { name, exact: true }).waitFor()
  await bridge.settle()
}

await forEachBrowser(async ({ name, browser }) => {
  const page = await browser.newPage({
    viewport: landscapes[0],
    hasTouch: true,
    storageState: savedLanguage('fr'),
  })
  const bridge = await openEngineBridge(page)
  for (const size of landscapes) {
    await page.setViewportSize(size)
    for (const screen of landscapeScreens) {
      await openScreen(bridge, page, screen)
      await checkLandscape(page, screen, size)
      if (screen.scene) await checkScene(page, bridge, screen, size)
    }
  }
  for (const size of portraits) {
    await page.setViewportSize(size)
    for (const screen of landscapeScreens) {
      await openScreen(bridge, page, screen)
      await checkPortrait(page, screen, size)
    }
  }
  assert.deepEqual(bridge.errors, [])
  console.log(
    'PASS',
    name,
    landscapeScreens.length,
    'screens keep their commands reachable on phones and tablets',
  )
})
