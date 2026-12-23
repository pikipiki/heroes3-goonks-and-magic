import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import {
  assertInside,
  containerBox,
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
  boxes.chrome = await containerBox(
    page.getByRole('region', { name: /Goonk/ }),
    /button "(Game menu|Menu du jeu)"/,
  )
  boxes.header = await containerBox(main, /heading .*\[level=1\]/)
  boxes.dock = await containerBox(
    main,
    /- paragraph .* · (Ready to play|Prêt à jouer)$/,
  )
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
    const { chrome, header, dock } = boxes
    assert(
      header.y >= bottom(chrome),
      'Setup title follows the shared command band',
    )
    assert(dock.y >= bottom(header), 'Start actions follow the header')
    for (const part of [header, dock, boxes.title])
      assert(
        part.x >= chrome.x,
        'Setup header and actions stay in the right rail ' +
          JSON.stringify({ label, chrome, part }),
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
    const bridge = await openEngineBridge(page)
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
