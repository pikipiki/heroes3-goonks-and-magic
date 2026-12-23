import assert from 'node:assert/strict'
import {
  assertInside,
  forEachBrowser,
  openEngineBridge,
} from './engine-bridge-fixture.mjs'

const sizes = [
  { width: 320, height: 568 },
  { width: 390, height: 740 },
  { width: 568, height: 320 },
  { width: 844, height: 390 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
]
const labels = [
  'Heroes',
  'Gold',
  'Wood and ore',
  'Rare resources',
  'Obelisks',
  'Artifacts',
  'Army strength',
  'Daily income',
]
const names = [
  'Red',
  'Blue',
  'Green',
  'Orange',
  'Purple',
  'Tan',
  'Pink',
  'Teal',
]

function guild(count) {
  const players = names.slice(0, count).map((name, color) => ({ color, name }))
  const ranks = Object.fromEntries(
    players.map(({ color }) => [color, color + 1]),
  )
  return {
    mode: 'dialog',
    dialogKind: 'thieves-guild',
    thievesGuild: { players, rows: labels.map((label) => ({ label, ranks })) },
  }
}

async function checkRankings(page, size, count) {
  const dialog = page.getByRole('dialog', { name: /Thieves/ })
  await dialog.getByRole('tab', { name: 'Table' }).click()
  const panel = dialog.getByRole('tabpanel', { name: 'Table' })
  const headers = panel.getByRole('columnheader')
  await headers.nth(count).waitFor()
  assert.equal(await headers.count(), count + 1)
  assert.equal(await panel.getByRole('cell').count(), count * labels.length)
  const frame = await panel.boundingBox()
  const details = JSON.stringify({ size, count })
  assertInside(
    frame,
    { x: 0, y: 0, ...size },
    'Rankings stay on screen ' + details,
  )
  for (const part of [
    panel.getByRole('table'),
    headers.first(),
    headers.last(),
    panel.getByRole('cell').last(),
  ])
    assertInside(
      { ...(await part.boundingBox()), y: 0, height: 0 },
      { ...frame, y: 0, height: 0 },
      'Table fits ' + details,
    )
}

await forEachBrowser(async ({ name, browser }) => {
  const page = await browser.newPage({ hasTouch: true })
  const bridge = await openEngineBridge(page)
  for (const size of sizes) {
    await page.setViewportSize(size)
    for (const count of [5, 8]) {
      await bridge.replace(guild(count))
      await checkRankings(page, size, count)
    }
  }
  assert.deepEqual(bridge.errors, [])
  console.log(
    'PASS ' +
      name +
      ' guild rankings: 5/8 kingdoms, phone/tablet, portrait/landscape, no horizontal scroll',
  )
})
