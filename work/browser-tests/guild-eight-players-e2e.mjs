import assert from 'node:assert/strict'
import {
  forEachBrowser,
  openEngineBridge,
  savedLanguage,
  visibleBox,
} from './engine-bridge-fixture.mjs'

const sizes = [
  { width: 320, height: 568 },
  { width: 360, height: 659 },
  { width: 430, height: 932 },
  { width: 568, height: 320 },
  { width: 716, height: 279 },
  { width: 844, height: 390 },
  { width: 1024, height: 768 },
]
const rankings = [
  'Towns',
  'Heroes',
  'Gold',
  'Wood and ore',
  'Rare resources',
  'Obelisks',
  'Artifacts',
  'Army strength',
  'Daily income',
]
const measureText = `<script>addEventListener("inspect",()=>{const panel=document.querySelector("[role=dialog] [role=tabpanel]"),nodes=[panel,...panel.querySelectorAll("*")];reportEngineCall("text",[{
 cards:panel.querySelectorAll(".guild-profile-card").length,
 tops:[".guild-workspace",".guild-details",".guild-details .guild-player-field"].map(part=>document.querySelector("[role=dialog] "+part)?.getBoundingClientRect().top),
 widths:nodes.filter(node=>node.matches("[role=tabpanel],.guild-rankings,.guild-profile")).map(node=>node.scrollWidth-node.clientWidth),
 font:Math.min(...[...panel.querySelectorAll("td")].map(node=>parseFloat(getComputedStyle(node).fontSize))),
 whole:nodes.every(node=>{const style=getComputedStyle(node);return style.wordBreak==="normal"&&style.overflowWrap==="normal"&&style.hyphens==="none";}),
}]);});</script>`

function guildState(count) {
  const players = Array.from({ length: count }, (_, color) => ({
    color,
    hero: color === 7 ? 'Solmyr' : 'Gardien de Maille Maille',
    creature: 'Dragon de diamant',
    personality: 'Explorer',
    heroPortrait: color,
    creatureId: 165,
    primarySkills: [12 + color, 23 + color, 34 + color, 45 + color],
  }))
  const ranks = Object.fromEntries(
    players.map(({ color }) => [color, color + 1]),
  )
  return {
    mode: 'dialog',
    dialogKind: 'thieves-guild',
    day: 8,
    resources: [999, 999, 999, 999, 999, 999, 9999999, 999],
    thievesGuild: {
      primaryIcons: [0, 1, 2, 3],
      players,
      rows: rankings.map((label) => ({ label, ranks })),
    },
  }
}

async function assertReachable(locator, size) {
  assert.equal(await locator.count(), 1)
  await locator.click({ trial: true })
  const box = await visibleBox(locator, 'Control is shown')
  assert(
    box.width >= 48 &&
      box.height >= 48 &&
      box.x >= -1 &&
      box.y >= -1 &&
      box.right <= size.width + 1 &&
      box.bottom <= size.height + 1,
    JSON.stringify({ size, box }),
  )
}

async function textMetrics(bridge) {
  await bridge.emit('inspect')
  const [metrics] = bridge.recorded('text').at(-1)
  assert(
    metrics.widths.length > 0 && metrics.widths.every((extra) => extra <= 1),
    `Readable content fits ${JSON.stringify(metrics)}`,
  )
  return metrics
}

async function checkRankings({ dialog, bridge, size, count, close }) {
  await dialog.getByRole('tab').first().tap()
  const table = dialog.getByRole('table')
  assert.equal(await table.getByRole('columnheader').count(), count + 1)
  assert.equal(await table.getByRole('rowheader').count(), rankings.length)
  await assertReachable(close, size)
  const metrics = await textMetrics(bridge)
  assert(metrics.font >= 12, `Readable figures ${metrics.font}`)
  if (size.width <= size.height) return
  const bounds = await visibleBox(table, 'Rankings are shown')
  const cross = await visibleBox(close, 'Close is shown')
  assert(bounds.right <= cross.x + 1, 'Rankings stay beside the command rail')
}

async function checkDetails({ page, dialog, bridge, size, count }) {
  await dialog.getByRole('tab').nth(1).tap()
  const select = dialog.getByRole('combobox')
  await assertReachable(select, size)
  await select.tap()
  const options = page.getByRole('option')
  await options.first().waitFor()
  assert.equal(await options.count(), count)
  const chosen = (await options.last().innerText()).trim()
  await options.last().tap()
  await options.first().waitFor({ state: 'hidden' })
  assert.equal((await select.innerText()).trim(), chosen)
  const panel = dialog.getByRole('tabpanel')
  assert.equal(
    await panel.getByRole('definition').first().innerText(),
    String(12 + count - 1),
  )
  assert((await panel.innerText()).includes('Dragon de diamant'))
  const metrics = await textMetrics(bridge)
  assert(metrics.whole, 'Words never split')
  assert.equal(metrics.cards, 2, 'The profile keeps its two cards')
  const [workspace, details, field] = metrics.tops
  assert(
    Math.abs(workspace - details) < 1 && Math.abs(details - field) < 1,
    `The profile begins at the content top ${metrics.tops}`,
  )
  const before = await panel.ariaSnapshot({ mode: 'ai' })
  for (let update = 0; update < 20; update += 1)
    await bridge.replace(guildState(count))
  assert.equal(
    await panel.ariaSnapshot({ mode: 'ai' }),
    before,
    'Updates preserve the selected profile and its elements',
  )
}

async function openGuild(browser, language) {
  const page = await browser.newPage({
    hasTouch: true,
    storageState: savedLanguage(language),
  })
  const bridge = await openEngineBridge(page, { markup: measureText })
  const name = language === 'fr' ? 'Fermer' : 'Close'
  return {
    page,
    bridge,
    dialog: page.getByRole('dialog'),
    close: page.getByRole('button', { name, exact: true }),
  }
}

await forEachBrowser(async ({ name, browser }) => {
  for (const language of ['fr', 'en']) {
    const guild = await openGuild(browser, language)
    for (const size of sizes)
      for (const count of [2, 8]) {
        await guild.page.setViewportSize(size)
        await guild.bridge.replace(guildState(count))
        await guild.dialog.waitFor()
        await checkRankings({ ...guild, size, count })
        await checkDetails({ ...guild, size, count })
        const before = guild.bridge.commands(1).length
        await guild.close.tap()
        await guild.bridge.settle()
        assert.equal(guild.bridge.commands(1).length, before + 1)
        await guild.bridge.replace({ mode: 'map', turn: true })
      }
    assert.deepEqual(guild.bridge.errors, [])
    await guild.page.close()
  }
  console.log(
    'PASS',
    name,
    '2/8 players, FR/EN, seven viewports, readable rankings, complete selectable profiles, no split words and native Close',
  )
})
