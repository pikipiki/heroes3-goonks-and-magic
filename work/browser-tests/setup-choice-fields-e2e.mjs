import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import path from 'node:path'
import {
  assertSameBox,
  openSimulatedEngine,
  pixels,
  right,
  steady,
} from './simulated-engine.mjs'

const output = process.env.REVIEW_OUTPUT
if (output) mkdirSync(output, { recursive: true })

const wording = {
  fr: {
    generator: 'Générateur de carte aléatoire',
    difficulty: ['Difficulté', 'Normale', 'Difficile'],
    income: ['Revenus de Player one', '80 %', '85 %'],
    size: ['Taille de la carte', 'XL', 'Moyenne'],
    commanders: ['Commandants', 'Carte', 'Oui'],
  },
  en: {
    generator: 'Random map generator',
    difficulty: ['Difficulty', 'Normal', 'Hard'],
    income: ['Income for Player one', '80 %', '85 %'],
    size: ['Map size', 'XL', 'Medium'],
    commanders: ['Commanders', 'Map', 'On'],
  },
}
const viewports = [
  { width: 320, height: 568 },
  { width: 360, height: 659 },
  { width: 716, height: 279 },
  { width: 568, height: 320 },
]
const player = { color: 0, name: 'Player one', faction: -1, factions: [] }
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
  players: [{ ...player, incomePercent: 80 }],
  factions: [],
  wogOptionsEditable: true,
  wogOptions: Array(30).fill(-1),
}
const settings = {
  difficulty: {
    call: ['command', 25, 2, 0, 0, 0, 0],
    acknowledged: { difficulty: 2 },
  },
  size: {},
  income: {
    call: ['command', 1210, 0, 85, 0, 0, 0],
    acknowledged: { players: [{ ...player, incomePercent: 85 }] },
  },
}

const boxesOf = async (locator) =>
  Promise.all((await locator.all()).map((item) => item.boundingBox()))
const groupNamed = (page, name) =>
  page.getByRole('radiogroup', { name, exact: true })
const radioNamed = (group, name) =>
  group.getByRole('radio', { name, exact: true })
const chosen = (group, name) =>
  group.getByRole('radio', { name, exact: true, checked: true })

function checkTiles({ radios, icons, texts, group }, viewport, label) {
  const details = JSON.stringify({ label, viewport, radios, icons, texts })
  assert.equal(icons.length, radios.length, `One icon per choice ${details}`)
  assert.equal(texts.length, radios.length, `One text per choice ${details}`)
  for (const [index, icon] of icons.entries()) {
    assert.equal(icon.height, 24, `Icon height ${details}`)
    assert(
      icon.width <= 60.5 && Math.abs(icon.width - icons[0].width) <= 1,
      `The icons of a group share one frame ${details}`,
    )
    if (viewport.width >= 700)
      assert(Math.abs(icon.width - 60) < 1, `Full frame ${details}`)
    const next = radios[index + 1]
    if (next && Math.abs(next.y - radios[index].y) < 1) {
      const pitch = next.x - radios[index].x
      const taken = (texts[index].width + texts[index + 1].width) / 2
      assert(taken + 4 <= pitch, `Texts stay inside their tiles ${details}`)
    }
    assert(
      texts[index].x >= group.x - 1 && right(texts[index]) <= right(group) + 1,
      `Texts stay inside the group ${details}`,
    )
  }
}

async function readGroup(engine, group) {
  return steady(engine, async () => ({
    group: await group.boundingBox(),
    radios: await boxesOf(group.getByRole('radio')),
    icons: await boxesOf(group.getByAltText('', { exact: true })),
    texts: await boxesOf(group.getByText(/\S/u)),
  }))
}

async function checkIconsDrawn(group) {
  for (const icon of await group.getByAltText('', { exact: true }).all()) {
    const { width, height, colourAt } = await pixels(icon)
    const colours = new Set()
    for (let row = 0; row < height; row += 1)
      for (let column = 0; column < width; column += 1)
        colours.add(colourAt(column, row).join())
    assert(colours.size > 8, `Icon drawn, ${colours.size} colours`)
  }
}

function assertStill(before, after, label) {
  assertSameBox(after.group, before.group, `${label}, group`)
  for (const part of ['radios', 'icons', 'texts'])
    for (const [index, box] of before[part].entries())
      assertSameBox(after[part][index], box, `${label}, ${part} ${index}`)
}

async function checkSetting(engine, language, viewport, setting) {
  const [name, current, wanted] = wording[language][setting]
  const { call, acknowledged } = settings[setting]
  const label = `${language} ${viewport.width} ${setting}`
  const group = groupNamed(engine.page, name)
  assert.equal(await group.count(), 1, label)
  assert.equal(await group.getByRole('button').count(), 0, label)
  if (!call) await group.getByText(current, { exact: true }).tap()
  await chosen(group, current).waitFor()
  await group.getByText(wanted, { exact: true }).scrollIntoViewIfNeeded()
  await group.scrollIntoViewIfNeeded()
  const before = await readGroup(engine, group)
  checkTiles(before, viewport, label)
  await checkIconsDrawn(group)
  await engine.settle()
  const tap = () => group.getByText(wanted, { exact: true }).tap()
  if (call) await engine.expectCall(call, tap)
  else await tap()
  await chosen(group, wanted).waitFor()
  const stale = await engine.send()
  assertStill(before, await readGroup(engine, group), `${label}, pending`)
  assert.equal(
    await chosen(group, wanted).count(),
    1,
    `${label}: kept while the engine lags`,
  )
  const acknowledgement = await engine.send(acknowledged)
  assert.deepEqual([...stale, ...acknowledgement], [], `${label}: same inputs`)
  assertStill(before, await readGroup(engine, group), `${label}, confirmed`)
  assert.equal(await chosen(group, wanted).count(), 1, `${label}: confirmed`)
  assert(await radioNamed(group, wanted).isEnabled(), `${label}: enabled`)
  await engine.expectSilence(`${label}: exactly one call per choice`)
  if (output)
    await group.screenshot({
      path: path.join(
        output,
        `${engine.kind}-${language}-${viewport.width}x${viewport.height}-${setting}.png`,
      ),
    })
}

async function checkCommanders(engine, language) {
  const { page } = engine
  await page.getByRole('button', { name: 'Options WoG', exact: true }).tap()
  const [name, current, wanted] = wording[language].commanders
  const group = groupNamed(page, name)
  await chosen(group, current).waitFor()
  await engine.expectCall(['command', 109, 0, 1, 0, 0, 0], () =>
    group.getByText(wanted, { exact: true }).tap(),
  )
  await chosen(group, wanted).waitFor()
}

async function checkKeyboard(engine, language) {
  const [name, current, wanted] = wording[language].difficulty
  await engine.send({ difficulty: 1 })
  const group = groupNamed(engine.page, name)
  const focused = radioNamed(group, current)
  await focused.focus()
  await engine.expectCall(settings.difficulty.call, () =>
    focused.press('ArrowRight'),
  )
  await engine.expectSilence('The keyboard sends a single call')
  await engine.send(settings.difficulty.acknowledged)
  await chosen(group, wanted).waitFor()
}

for (const kind of ['chromium', 'webkit'])
  for (const language of ['fr', 'en']) {
    const engine = await openSimulatedEngine(kind, {
      language,
      viewport: viewports[0],
      watched: '[data-setup-choice]',
    })
    try {
      await engine.send(lobby)
      const generator = engine.page.getByRole('button', {
        name: wording[language].generator,
        exact: true,
      })
      if ((await generator.getAttribute('aria-expanded')) !== 'true')
        await generator.tap()
      await groupNamed(engine.page, wording[language].size[0]).waitFor()
      for (const viewport of viewports) {
        await engine.page.setViewportSize(viewport)
        await engine.send(lobby)
        for (const setting of Object.keys(settings))
          await checkSetting(engine, language, viewport, setting)
      }
      await checkKeyboard(engine, language)
      await checkCommanders(engine, language)
      await engine.finish()
      console.log(
        `PASS ${kind} ${language}: ${viewports.length} sizes, 3 settings, keyboard, WoG rule, ${engine.total()} ordered calls`,
      )
    } finally {
      await engine.close()
    }
  }
