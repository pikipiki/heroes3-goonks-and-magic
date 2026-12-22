import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import {
  forEachBrowser,
  openEngineBridge,
  savedLanguage,
} from './engine-bridge-fixture.mjs'

const output = process.env.REVIEW_OUTPUT || '/tmp/goonk-lobby-income'
const words = {
  fr: 'Revenus de Alexandre le Conquérant',
  en: 'Income for Alexandre le Conquérant',
}
const viewports = [
  { width: 320, height: 568 },
  { width: 390, height: 844 },
  { width: 568, height: 280 },
  { width: 844, height: 390 },
  { width: 1440, height: 900 },
]
const factions = [
  { id: 0, key: 'core:castle', name: 'Castle' },
  { id: 9, key: 'goonk:goonk', name: 'Goonk' },
]
const lobby = (incomePercent, lobbyReady = true) => ({
  mode: 'lobby',
  lobbyReady,
  lobbyHumanCount: 1,
  selectedMap: 'Income review',
  difficulty: 1,
  selectedFaction: 9,
  allowRandomFaction: false,
  factions,
  maps: [
    {
      index: 0,
      name: 'Income review',
      width: 36,
      height: 36,
      players: 2,
      castleChoice: true,
    },
  ],
  players: [
    {
      color: 0,
      name: 'Alexandre le Conquérant',
      faction: 9,
      factions,
      incomePercent,
    },
    { color: 1, name: 'Ordinateur', faction: 0, factions, incomePercent: 85 },
  ],
})
const results = []
mkdirSync(output, { recursive: true })

async function checkIncome({ page, bridge, title, viewport, picture }) {
  const mouse = viewport.width === 1440
  const group = page.getByRole('radiogroup', { name: title })
  const choice = (percent) =>
    group.getByRole('radio', { name: new RegExp(`^${percent}\\s?%$`) })
  const label = group.getByText(/^70\s?%$/)
  await bridge.replace(lobby(100))
  await page.getByRole('heading', { name: title }).waitFor()
  await label.scrollIntoViewIfNeeded()
  const text = await label.boundingBox()
  assert(text.x >= 0 && text.x + text.width <= viewport.width + 1)
  const dot = await choice(70).boundingBox()
  const middle = {
    x:
      (Math.min(dot.x, text.x) +
        Math.max(dot.x + dot.width, text.x + text.width)) /
      2,
    y:
      (Math.min(dot.y, text.y) +
        Math.max(dot.y + dot.height, text.y + text.height)) /
      2,
  }
  const press = (point) =>
    mouse
      ? page.mouse.click(point.x, point.y)
      : page.touchscreen.tap(point.x, point.y)
  for (const offset of [-23, 23]) {
    await bridge.clear()
    await press({ x: middle.x + offset, y: middle.y + offset })
    await bridge.settle()
    assert.deepEqual(
      bridge.commands(1210).map((command) => command.slice(0, 3)),
      [[1210, 0, 70]],
      'One command per gesture on a 48 px target ' +
        JSON.stringify({ picture, offset, middle, dot, text }),
    )
    await bridge.replace(lobby(70))
    await bridge.replace(lobby(100))
  }
  await bridge.replace(lobby(70))
  assert(await choice(70).isChecked())
  await page.screenshot({
    animations: 'disabled',
    path: path.join(output, picture + '.png'),
  })
  await bridge.replace(lobby(70, false))
  assert(await choice(70).isDisabled())
  await bridge.replace(lobby(85))
  assert(await choice(85).isChecked())
  assert.equal(await choice(70).isChecked(), false)
  await bridge.replace({ ...lobby(85), players: [] })
  await group.waitFor({ state: 'detached' })
  assert.equal(
    await page.getByRole('radiogroup', { name: /Ordinateur/ }).count(),
    0,
  )
  await page.screenshot({
    animations: 'disabled',
    path: path.join(output, picture + '-empty.png'),
  })
}

await forEachBrowser(async ({ name, browser }) => {
  for (const [language, title] of Object.entries(words))
    for (const viewport of viewports) {
      const context = await browser.newContext({
        viewport,
        hasTouch: viewport.width !== 1440,
        reducedMotion: 'reduce',
        storageState: savedLanguage(language),
      })
      const page = await context.newPage()
      const bridge = await openEngineBridge(page)
      await checkIncome({
        page,
        bridge,
        title,
        viewport,
        picture: `${name}-${language}-${viewport.width}x${viewport.height}`,
      })
      assert.deepEqual(bridge.errors, [])
      results.push({
        name,
        language,
        viewport,
        minimumTarget: 48,
        oneCommandPerGesture: true,
        command: [1210, 0, 70],
      })
      await context.close()
    }
})
writeFileSync(
  path.join(output, 'result.json'),
  JSON.stringify({ passed: true, errors: [], results }, null, 2),
)
console.log(
  'PASS lobby income',
  results.length,
  'browser/language/viewport cases',
)
