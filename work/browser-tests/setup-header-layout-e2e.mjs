import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import {
  assertInside,
  forEachBrowser,
  openEngineBridge,
  savedLanguage,
} from './engine-bridge-fixture.mjs'

const output = process.env.REVIEW_OUTPUT || '/tmp/goonk-setup-header'
const lobby = {
  lobbyReady: true,
  lobbyHumanCount: 1,
  selectedMap: 'The King and Queen',
  selectedFaction: -1,
  difficulty: 1,
  maps: [
    {
      index: 0,
      name: 'The King and Queen',
      width: 144,
      height: 144,
      players: 2,
      castleChoice: true,
      humanSeats: 1,
    },
    {
      index: 1,
      name: 'Another map',
      width: 72,
      height: 72,
      players: 4,
      humanSeats: 1,
    },
  ],
  players: [
    {
      color: 0,
      name: 'Player one',
      incomePercent: 80,
      faction: -1,
      factions: [],
    },
  ],
  factions: [],
  wogOptionsEditable: true,
  wogOptions: Array(30).fill(-1),
}
const sizes = [
  { width: 320, height: 568 },
  { width: 390, height: 844 },
  { width: 716, height: 279 },
  { width: 752, height: 284 },
  { width: 844, height: 390 },
]
const styles = [
  'mobile.css',
  'game-menu.css',
  'h3-theme.css',
  'mobile-upgrade.css',
]
mkdirSync(output, { recursive: true })

const bottom = (box) => box.y + box.height

const measure = async (page) => {
  const main = page.getByRole('main')
  const parts = {
    eyebrow: main.getByText(/^(Heroes|Héros) Goonk$/),
    choice: main.getByText(lobby.selectedMap, { exact: true }).first(),
    status: main.getByText(/ · (Ready to play|Prêt à jouer)$/),
    start: page.getByRole('button', {
      name: /^(Start adventure|Load game|Commencer l’aventure|Charger une partie)$/,
    }),
    title: page.getByRole('heading', { level: 1 }),
    menu: page.getByRole('button', { name: /^(Game menu|Menu du jeu)$/ }),
    close: page.getByRole('button', { name: /^(Close|Fermer)$/ }),
  }
  assert.equal(await parts.close.count(), 1, 'One visible close')
  await parts.close.tap({ trial: true })
  const boxes = {}
  for (const [name, part] of Object.entries(parts))
    boxes[name] = await part.boundingBox()
  return { parts, boxes }
}

async function checkHeader({ page, bridge, mode, size, label }) {
  await page.setViewportSize(size)
  await bridge.replace({ ...lobby, mode })
  const { parts, boxes } = await measure(page)
  writeFileSync(
    path.join(output, label + '.json'),
    JSON.stringify(boxes, null, 2),
  )
  await page.screenshot({ path: path.join(output, label + '.png') })
  for (const name of Object.keys(boxes))
    assertInside(
      boxes[name],
      { x: 0, y: 0, ...size },
      label + ': ' + name + ' inside viewport',
    )
  if (size.width > size.height) {
    const band = Math.max(bottom(boxes.menu), bottom(boxes.close))
    assert(
      boxes.eyebrow.y >= band,
      'Setup title follows the shared command band',
    )
    const header = Math.max(bottom(boxes.title), bottom(boxes.choice))
    assert(boxes.status.y >= header, 'Start actions follow the header')
    assert(boxes.start.y >= header, 'The start button follows the header')
    assert(
      boxes.title.x >= boxes.menu.x,
      'Setup title stays in right rail ' + label,
    )
  }
  await bridge.clear()
  await parts.close.tap()
  await bridge.lastCommand([0])
  assert.equal(
    bridge.commands().length,
    1,
    'Shared close delegates exactly once',
  )
  await bridge.replace({ ...lobby, mode })
  await parts.menu.tap()
  const menu = page.getByRole('dialog', { name: /Goonk/ })
  await menu.waitFor()
  await menu.getByRole('button', { name: /^(Close|Fermer)$/ }).tap()
  await menu.waitFor({ state: 'hidden' })
}

await forEachBrowser(async ({ name, browser }) => {
  for (const language of ['fr', 'en']) {
    const context = await browser.newContext({
      hasTouch: true,
      serviceWorkers: 'block',
      storageState: savedLanguage(language),
    })
    const page = await context.newPage()
    const bridge = await openEngineBridge(page, { styles })
    for (const mode of ['lobby', 'load'])
      for (const size of sizes)
        await checkHeader({
          page,
          bridge,
          mode,
          size,
          label: `${name}-${mode}-${language}-${size.width}x${size.height}`,
        })
    assert.deepEqual(bridge.errors, [])
    await context.close()
  }
  console.log(
    'PASS',
    name,
    'setup header/close/menu without overlap FR/EN portrait/landscape',
  )
})
