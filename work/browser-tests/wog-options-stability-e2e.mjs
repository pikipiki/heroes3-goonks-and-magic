import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import {
  elementReference,
  forEachBrowser,
  openEngineBridge,
  savedLanguage,
} from './engine-bridge-fixture.mjs'
import { restingBox } from './touch-gestures.mjs'

const words = {
  fr: { yes: 'Oui', no: 'Non', start: 'Commencer l’aventure' },
  en: { yes: 'On', no: 'Off', start: 'Start adventure' },
}
const sizes = [
  { width: 320, height: 568 },
  { width: 390, height: 844 },
  { width: 430, height: 932 },
  { width: 568, height: 280 },
  { width: 716, height: 279 },
  { width: 844, height: 390 },
]
const lobby = {
  mode: 'lobby',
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
    },
  ],
  players: [],
  factions: [],
  wogOptionsEditable: true,
}
const results = []

async function chooseRule({ page, bridge, text, rules, settings }, index) {
  const region = page.getByRole('region', { name: 'Options WoG' })
  const value = settings[index] === 1 ? 0 : 1
  const field = region.getByRole('group').nth(index)
  const choice = field.getByRole('radio', {
    name: value ? text.yes : text.no,
    exact: true,
  })
  const label = field.getByText(value ? text.yes : text.no, { exact: true })
  const start = page.getByRole('button', { name: text.start })
  await restingBox(label, bridge)
  await label.tap({ trial: true })
  await restingBox(label, bridge)
  const parts = {
    label,
    field,
    start,
    next: page.getByRole('heading', { level: 3 }).last(),
    summary: rules,
    status: region.getByRole('status'),
  }
  const measure = async () => {
    const places = {}
    for (const [name, part] of Object.entries(parts))
      places[name] = await part.boundingBox()
    return places
  }
  const reference = await elementReference(label)
  const input = await elementReference(choice)
  const before = await measure()
  const expectStill = async (moment) => {
    for (let frame = 0; frame < 4; frame += 1) {
      await bridge.settle()
      const sample = await measure()
      for (const name of Object.keys(parts))
        for (const key of ['x', 'y', 'width', 'height'])
          assert(
            Math.abs(sample[name][key] - before[name][key]) <= 1,
            `Rule ${index} ${moment}: ${name} ${key} moved ${JSON.stringify({ before, sample })}`,
          )
    }
    assert.equal(
      await elementReference(label),
      reference,
      'Selection never replaces the choice',
    )
  }
  await label.tap()
  await bridge.lastCommand([109, index, value])
  assert(await choice.isDisabled())
  assert(
    await choice.isChecked(),
    'Selected option remains visible during acknowledgement',
  )
  await expectStill('while pending')
  settings[index] = value
  await bridge.replace({ ...lobby, wogOptions: settings })
  assert(await choice.isEnabled())
  assert(await choice.isChecked())
  await expectStill('after confirmation')
  assert.equal(
    await elementReference(choice),
    input,
    'Selection never replaces the radio input',
  )
}

await forEachBrowser(async ({ name, browser }) => {
  for (const language of ['fr', 'en']) {
    const context = await browser.newContext({
      viewport: sizes[0],
      hasTouch: true,
      storageState: savedLanguage(language),
    })
    const page = await context.newPage()
    const bridge = await openEngineBridge(page)
    const settings = Array(32).fill(-1)
    const rules = page.getByRole('button', { name: 'Options WoG' })
    await bridge.replace({ ...lobby, wogOptions: settings })
    await rules.tap()
    const last =
      (await page
        .getByRole('region', { name: 'Options WoG' })
        .getByRole('group')
        .count()) - 1
    assert(last > 20, 'The rules are listed: ' + last)
    for (const viewport of sizes) {
      await page.setViewportSize(viewport)
      for (const index of [0, last]) {
        await chooseRule(
          { page, bridge, text: words[language], rules, settings },
          index,
        )
        results.push({ name, language, viewport, index, stable: true })
      }
    }
    assert.deepEqual(bridge.errors, [])
    await context.close()
  }
  console.log(
    'PASS',
    name,
    'WoG selection keeps scroll, control positions, status height, footer and input identity through pending/confirmation',
  )
})
writeFileSync(
  '/tmp/wog-options-stability.json',
  JSON.stringify(results, null, 2),
)
