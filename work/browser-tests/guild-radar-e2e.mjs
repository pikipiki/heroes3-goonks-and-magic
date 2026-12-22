import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import {
  assertInside,
  forEachBrowser,
  openEngineBridge,
  savedLanguage,
} from './engine-bridge-fixture.mjs'

const output = process.env.REVIEW_OUTPUT || '/tmp/heroes-guild-radar'
const sizes = [
  { width: 320, height: 568 },
  { width: 360, height: 659 },
  { width: 716, height: 279 },
  { width: 568, height: 320 },
]
const words = {
  fr: {
    title: /Guilde des voleurs/,
    table: 'Tableau',
    details: 'Détails',
    first: 'Rouge',
    axes: [
      'Villes',
      'Héros',
      'Or',
      'Bois / minerai',
      'Rares',
      'Obélisques',
      'Artefacts',
      'Armées',
      'Revenus',
    ],
    last: 'Rose',
    compare: /Comparer/,
    insufficient: /^Renseignements communs insuffisants/,
    inspect: /Royaume/,
  },
  en: {
    title: /Thieves/,
    table: 'Table',
    details: 'Details',
    first: 'Red',
    axes: [
      'Towns',
      'Heroes',
      'Gold',
      'Wood / ore',
      'Rares',
      'Obelisks',
      'Artifacts',
      'Army',
      'Income',
    ],
    last: 'Pink',
    compare: 'Compare with',
    insufficient: /^Not enough shared intelligence/,
    inspect: 'Kingdom to inspect',
  },
}
const labels = [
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
const kingdoms = Array.from({ length: 8 }, (_unused, color) => ({
  color,
  hero: 'Catherine',
  personality: 'Warrior',
  primarySkills: [12, 13, 14, 15],
  creature: 'Dragon',
}))
const ranks = Object.fromEntries(
  kingdoms.map(({ color }) => [color, color + 1]),
)
const guild = (thievesGuild) => ({
  mode: 'dialog',
  dialogKind: 'thieves-guild',
  thievesGuild,
})
const complete = guild({
  players: kingdoms,
  rows: labels.map((label) => ({ label, ranks })),
})
const limitedTo = (known) =>
  guild({
    players: [{ color: 0 }, { color: 1 }],
    rows: [
      { label: 'Towns', ranks: { 0: 1 } },
      { label: 'Gold', ranks: { 0: 1 } },
      { label: 'Heroes', ranks: { 0: 2 } },
    ].map((row, index) =>
      index < known ? { ...row, ranks: { ...row.ranks, 1: 2 } } : row,
    ),
  })
mkdirSync(output, { recursive: true })

function createJourney(page, text) {
  const dialog = page.getByRole('dialog', { name: text.title })
  const panel = dialog.getByRole('tabpanel')
  const chart = panel.getByText(text.axes[0], { exact: true })
  return {
    dialog,
    panel,
    chart,
    openTab: (name) => dialog.getByRole('tab', { name, exact: true }).click(),
    select: async (name, option) => {
      await panel.getByRole('combobox', { name }).click()
      await page.getByRole('option', { name: option, exact: true }).click()
      await page.getByRole('listbox').waitFor({ state: 'hidden' })
    },
  }
}

async function expectFit(panel, content, message) {
  assertInside(
    { ...(await content.boundingBox()), y: 0, height: 0 },
    { ...(await panel.boundingBox()), y: 0, height: 0 },
    message,
  )
}

async function compareKingdoms({ panel, chart, openTab, select }, text) {
  await openTab('Radar')
  await chart.waitFor()
  for (const label of text.axes)
    await expectFit(
      panel,
      panel.getByText(label, { exact: true }),
      'The radar never scrolls sideways',
    )
  await expectFit(
    panel,
    panel.getByRole('combobox').last(),
    'The radar choices never scroll sideways',
  )
  await select(text.inspect, text.first)
  await select(text.compare, text.last)
  await panel
    .getByText(text.first + ' / ' + text.last, { exact: true })
    .waitFor()
  await select(text.inspect, text.last)
  await select(text.compare, text.first)
  await panel
    .getByText(text.last + ' / ' + text.first, { exact: true })
    .waitFor()
  await chart.waitFor()
}

async function readRankings({ dialog, panel, openTab }, text) {
  await openTab(text.table)
  assert.equal(await dialog.getByRole('tabpanel', { name: 'Radar' }).count(), 0)
  assert.equal(await panel.getByRole('columnheader').count(), 9)
  assert.equal(await panel.getByRole('rowheader').count(), 9)
  assert.equal(await panel.getByRole('cell').count(), 72)
  await expectFit(
    panel,
    panel.getByRole('columnheader').last(),
    'Rankings never scroll sideways',
  )
}

async function reviewGuild({ page, bridge, text, size, picture }) {
  const journey = createJourney(page, text)
  const { dialog, panel, openTab } = journey
  await page.setViewportSize(size)
  await bridge.replace(complete)
  await dialog.getByRole('heading', { name: text.title }).waitFor()
  const close = dialog.getByRole('button', { name: /^(Close|Fermer)$/ })
  assert.equal(await close.count(), 1)
  assert.equal(await dialog.getByRole('tab').count(), 3)
  await compareKingdoms(journey, text)
  await page.screenshot({ path: `${output}/${picture}` })
  await readRankings(journey, text)
  await openTab(text.details)
  await panel.getByText('Catherine').waitFor()
  await bridge.clear()
  await close.click()
  await bridge.lastCommand([1])
  assert.equal(bridge.commands().length, 1)
  await bridge.replace({ mode: 'map' })
  await dialog.waitFor({ state: 'detached' })
}

async function reviewLimitedFacts({ page, bridge, text }) {
  const { panel, chart, openTab, select } = createJourney(page, text)
  for (const known of [0, 2]) {
    await bridge.replace(limitedTo(known))
    await openTab('Radar')
    await select(text.compare, 'Blue')
    await panel.getByText(text.insufficient).waitFor()
    for (let frame = 0; frame < 10; frame += 1) await bridge.settle()
    assert.equal(await chart.count(), 0, 'No radar from ' + known + ' rankings')
    assert.equal(
      await panel.getByRole('listitem').count(),
      3,
      'Limited intelligence retains all available facts without inventing a radar',
    )
  }
}

await forEachBrowser(async ({ name, browser }) => {
  for (const language of ['fr', 'en']) {
    const context = await browser.newContext({
      hasTouch: true,
      storageState: savedLanguage(language),
    })
    const page = await context.newPage()
    const bridge = await openEngineBridge(page)
    const journey = { page, bridge, text: words[language] }
    for (const size of sizes)
      await reviewGuild({
        ...journey,
        size,
        picture: `${name}-${language}-${size.width}x${size.height}.png`,
      })
    if (language === 'en') await reviewLimitedFacts(journey)
    assert.deepEqual(bridge.errors, [])
    await context.close()
  }
  console.log(
    `PASS ${name}: guild radar/table/details, 8 players, unknown ranks, portrait/landscape, close visibility`,
  )
})
