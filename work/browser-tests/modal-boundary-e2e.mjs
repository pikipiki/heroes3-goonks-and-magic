import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
import {
  eventually,
  expectClass,
  forEachBrowser,
  openEngineBridge,
  savedLanguage,
} from './engine-bridge-fixture.mjs'
import {
  closeInOrder,
  closeOutOfOrder,
  createJourney,
  expectMaterial,
  stackThreeLevels,
  trapInput,
} from './modal-boundary-stack.mjs'

const output = process.env.REVIEW_OUTPUT || '/tmp/goonk-modal-boundary'
const replacement = process.env.MODAL_BOUNDARY_SOURCE
const markup = `<style>body{margin:0;background:#241a10;color:#fff0cc}main{padding:8px}#mobile-app{position:fixed;inset:0;box-sizing:border-box}#mobile-app>:nth-child(3){position:absolute;top:0;left:0}section[aria-modal]{position:fixed;inset:8px;box-sizing:border-box;width:calc(100% - 16px);height:calc(100% - 16px);padding:16px;background:#302318;border:1px solid #a88c63;z-index:10}section[aria-label=upgrade]{z-index:20}section[aria-label=confirm]{z-index:30}</style>`
const viewports = [
  { width: 390, height: 844 },
  { width: 844, height: 390 },
]
const reports = []
mkdirSync(output, { recursive: true })

async function useSelect({ page, bridge, panel, focused, counted, run }, name) {
  const filter = panel(name).getByRole('combobox', { name: 'Army filter' })
  await filter.click()
  const list = page.getByRole('listbox')
  await list.waitFor()
  await run(...Array(12).fill(['refresh', name]))
  assert.equal(await list.count(), 1, 'The listbox stays interactive')
  assert.equal(
    await panel(name).getByRole('listbox').count(),
    0,
    'The MUI Select listbox is a body portal',
  )
  await list.getByRole('option', { name: 'Commanders' }).click()
  await list.waitFor({ state: 'hidden' })
  await counted('filter', [['b']])
  await focused('combobox', 'Select returns focus to its trigger')
  assert.match(await filter.textContent(), /Commanders/)
  await bridge.clear()
}

async function useMenu({ page, panel, focused, counted, run }, name) {
  const anchor = panel(name).getByRole('button', { name: 'Actions menu' })
  const menu = panel(name).getByRole('menu', { name: 'Army actions' })
  await anchor.click()
  await menu.waitFor()
  await run(...Array(12).fill(['refresh', name]))
  await menu.waitFor()
  await expectClass(
    menu,
    'MuiMenu-list',
    'The popup is a real MUI Menu inside its modal',
  )
  await menu.getByText('Inspect army').click()
  await counted('inspect', [[]])
  await menu.waitFor({ state: 'hidden' })
  await anchor.click()
  await menu.waitFor()
  await page.keyboard.press('Escape')
  await menu.waitFor({ state: 'hidden' })
  await focused('button "Actions menu"', 'Menu Escape returns to its anchor')
  await panel(name).waitFor()
  await counted('close', [])
}

async function answerPrompts(journey, name) {
  const { panel, button, counted, run, background, preserved } = journey
  const question = 'Delete saved game?'
  await run(['ask', 'confirmation'])
  await button(question, 'Cancel').click()
  await counted('answer', [[false]])
  await panel(question).waitFor({ state: 'hidden' })
  await run(['ask', 'confirmation'])
  await button(question, 'Delete').click()
  await counted('answer', [[false], [true]])
  await panel(question).waitFor({ state: 'hidden' })
  await run(['ask', 'notice'])
  await expectMaterial(journey, 'Saved game notice')
  await panel('Saved game notice').getByRole('button').last().click()
  await counted('notice', [[]])
  await panel(name).waitFor()
  await counted('close', [])
  const parents = name === 'upgrade' ? [['close', 'army']] : []
  await run(['close', name], ...parents)
  await background.waitFor()
  await preserved()
}

async function dimBackground({ page, panel, run }, { width, height }) {
  const square = { width: 2, height: 2 }
  const [right, bottom] = [width - 2, height - 2]
  const corners = [
    { x: 0, y: 0, ...square },
    { x: right, y: 0, ...square },
    { x: 0, y: bottom, ...square },
    { x: right, y: bottom, ...square },
  ]
  const brightness = async () => {
    const levels = []
    for (const clip of corners) {
      const { channels } = await sharp(await page.screenshot({ clip })).stats()
      levels.push(channels[0].mean + channels[1].mean + channels[2].mean)
    }
    return levels
  }
  await run(['setup'], ['addPanel', 'army'])
  const initial = await brightness()
  await run(['open', 'army'])
  await panel('army').waitFor()
  await eventually(
    brightness,
    (levels) => levels.every((level, index) => level < initial[index] * 0.7),
    'The MUI backdrop dims the four corners from ' + initial,
  )
}

async function closeWithControls(journey) {
  const { page, panel, button, counted, focused, run } = journey
  await run(['setup'], ['addPanel', 'army'], ['open', 'army'])
  await expectMaterial(journey, 'army')
  await button('army', 'Close').click()
  await panel('army').waitFor({ state: 'hidden' })
  await counted('close', [['army']])
  await run(['open', 'army'])
  await expectMaterial(journey, 'army')
  await page.keyboard.press('Escape')
  await panel('army').waitFor({ state: 'hidden' })
  await counted('close', [['army'], ['army']])
  await focused('button "Open army"', 'Closing returns outside focus')
}

async function keepNativeContract(journey) {
  const { page, panel, button, counted, run } = journey
  const name = 'Native choices'
  await run(['native'])
  await expectMaterial(journey, name)
  await counted('opened', [[true, 'outside the native top layer']])
  await page.keyboard.press('Escape')
  await counted('cancel', [[]])
  await counted('closed', [])
  await panel(name).waitFor()
  await run(['allowCancel'])
  await page.keyboard.press('Escape')
  await panel(name).waitFor({ state: 'hidden' })
  await counted('cancel', [[], []])
  await counted('closed', [[false, '']])
  await run(['reopen'])
  await button(name, 'Close native choices').click()
  await panel(name).waitFor({ state: 'hidden' })
  await counted('closed', [
    [false, ''],
    [false, 'accepted'],
  ])
}

async function requireChoice(journey) {
  const { page, panel, counted, run } = journey
  const choice = panel('Required choice')
  await run(['required'])
  await expectMaterial(journey, 'Required choice')
  await page.keyboard.press('Escape')
  await counted('required', [])
  await choice.waitFor()
  assert.deepEqual(
    await choice.getByRole('button').allTextContents(),
    ['Confirm choice'],
    'No invented close control',
  )
  await choice.getByRole('button').click()
  await choice.waitFor({ state: 'hidden' })
  await counted('required', [[]])
}

async function runComposition(journey, { viewport, nested, picture }) {
  const { page, bridge } = journey
  await bridge.clear()
  await page.setViewportSize(viewport)
  await stackThreeLevels(journey, nested)
  await trapInput(journey)
  await page.screenshot({ path: path.join(output, picture) })
  await closeInOrder(journey)
  await closeOutOfOrder(journey, nested)
  const name = nested ? 'upgrade' : 'army'
  await bridge.clear()
  await journey.run(['portals', name])
  await useSelect(journey, name)
  await useMenu(journey, name)
  await answerPrompts(journey, name)
  await dimBackground(journey, viewport)
  await closeWithControls(journey)
  if (nested) return
  await keepNativeContract(journey)
  await requireChoice(journey)
}

await forEachBrowser(async ({ name, browser }) => {
  for (const language of ['fr', 'en']) {
    const context = await browser.newContext({
      hasTouch: true,
      storageState: savedLanguage(language),
    })
    const page = await context.newPage()
    const bridge = await openEngineBridge(page, {
      styles: ['ui/material-components.css'],
      modules: ['/fixtures/modal-boundary-fixture.mjs'],
      eventName: 'fixture-command',
      overrides: replacement ? { 'ui/modal-boundary.mjs': replacement } : {},
      markup,
    })
    const journey = createJourney(page, bridge)
    for (const viewport of viewports)
      for (const nested of [false, true]) {
        const size = viewport.width + 'x' + viewport.height
        const shape = nested ? 'nested' : 'siblings'
        const picture = [name, language, size, shape].join('-') + '.png'
        await runComposition(journey, { viewport, nested, picture })
        reports.push({ browser: name, language, ...viewport, nested })
        console.log(name, language, size, shape, 'passed')
      }
    assert.deepEqual(bridge.errors, [])
    await context.close()
  }
})
writeFileSync(
  path.join(output, 'result.json'),
  JSON.stringify(reports, null, 2),
)
console.log(
  'PASS modal compositions FR/EN and MUI portals, 3 levels, focus traps, irregular closes, preserved inert state',
)
