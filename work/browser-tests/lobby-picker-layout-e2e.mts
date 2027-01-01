import assert from 'node:assert/strict'
import {
  assertInside,
  forEachBrowser,
  visibleBox,
} from './engine-bridge-fixture.mjs'
import { lobby, openLobby } from './lobby-visual-journey.mts'
import type { EdgedBox } from './engine-bridge-fixture.mjs'
import type { LobbyJourney } from './lobby-visual-journey.mts'
import type { Browser, Locator } from 'playwright-core'

const pictures = process.env.REVIEW_OUTPUT
const sizes = (
  [
    [320, 740],
    [360, 740],
    [390, 844],
    [568, 320],
    [716, 412],
    [844, 390],
    [1180, 820],
  ] satisfies ReadonlyArray<readonly [number, number]>
).map(([width, height]) => ({ width, height }))
const longTitle =
  'The Unexpected Inheritance of the Southern Mountaineers and Their Allies'
interface LabelWords {
  names: string
  longest: string[]
  back: string
  close: string
}
const labels: Record<string, LabelWords> = {
  en: {
    names:
      'Castle,Rampart,Tower,Inferno,Necropolis,Dungeon,Stronghold,Fortress,Conflux,Goonk Castle',
    longest: ['Necropolis', 'Stronghold', 'Goonk Castle'],
    back: 'Back',
    close: 'Close',
  },
  fr: {
    names:
      'Château,Rempart,Tour,Hadès,Nécropole,Donjon,Bastion,Forteresse,Conflux,Château Goonk',
    longest: ['Forteresse', 'Nécropole', 'Château Goonk'],
    back: 'Retour',
    close: 'Fermer',
  },
}
const maps = lobby.maps.map((map, index) =>
  index === 0 ? { ...map, name: longTitle } : map,
)
const savedGames = {
  mode: 'load',
  lobbyReady: true,
  selectedIndex: 0,
  maps: Array.from({ length: 6 }, (entry, index) => ({
    index,
    name: index ? 'Autosave ' + index : longTitle,
  })),
}

const button: (picker: Locator, name: string) => Locator = (picker, name) =>
  picker.getByRole('button', { name, exact: true })

const closing: (picker: Locator, words: LabelWords) => Locator = (
  picker,
  words,
) => picker.getByRole('button', { name: new RegExp('^' + words.close) })

interface Layout {
  back: EdgedBox
  frame: EdgedBox
  landscape: boolean
}

async function checkFrame(
  picker: Locator,
  size: { width: number; height: number },
  words: LabelWords,
): Promise<Layout> {
  const landscape = size.width > size.height
  const frame = await visibleBox(picker, 'The choice window is drawn')
  const screen = { x: 0, y: 0, ...size }
  assertInside(frame, screen, 'The window stays on screen')
  assertInside(screen, frame, 'The window covers the whole screen')
  const title = await visibleBox(
    picker.getByRole('heading', { level: 2 }),
    'Title',
  )
  const close = await visibleBox(closing(picker, words), 'Close')
  const back = await visibleBox(button(picker, words.back), 'Back')
  const list = await visibleBox(picker.getByRole('group').last(), 'Choices')
  for (const box of [title, close, back])
    assertInside(box, frame, 'Every control stays in the window')

  assert(back.y > size.height - 100, 'The action is at the bottom')
  if (landscape) {
    for (const box of [title, close, back])
      assert(box.x >= list.right, 'Title and actions form the right column')

    assert(list.right > size.width / 2, 'The choices keep most of the width')
  } else {
    assert(close.bottom <= list.y + 1, 'The title is above the choices')
  }

  return { back, frame, landscape }
}

async function checkChoices(
  picker: Locator,
  texts: readonly string[],
  { back, frame, landscape }: Layout,
): Promise<void> {
  for (const text of texts) {
    const choice = picker.getByRole('button', { name: text }).first()
    await choice.scrollIntoViewIfNeeded()
    const tile = await visibleBox(choice, text)
    const name = await visibleBox(choice.getByText(text, { exact: true }), text)
    assertInside(name, tile, 'The whole name stays in its choice')
    assertInside(tile, frame, 'The choice stays in the window')
    if (landscape) assert(tile.right <= back.x, 'No choice under the actions')

    await choice.tap({ trial: true })
  }
}

async function eachSize(
  journey: LobbyJourney,
  {
    opener,
    texts,
    words,
    label,
  }: {
    opener: Locator
    texts: readonly string[]
    words: LabelWords
    label: string
  },
): Promise<void> {
  const { page, picker } = journey
  for (const size of sizes) {
    await page.setViewportSize(size)
    await opener.tap()
    const layout = await checkFrame(picker, size, words)
    if (pictures)
      await page.screenshot({ path: `${pictures}/${label}-${size.width}.png` })

    await checkChoices(picker, texts, layout)
    await button(picker, words.back).tap({ trial: true })
    await closing(picker, words).tap()
    await picker.waitFor({ state: 'hidden' })
  }
}

async function run(
  browser: Browser,
  language: string,
  engine: string,
): Promise<void> {
  const words = labels[language]
  if (words === undefined) {
    throw new Error('Missing labels')
  }

  const names = words.names.split(',')
  const factions = lobby.factions.map((faction) => ({
    ...faction,
    name: names[faction.id],
  }))
  const journey = await openLobby(browser, language)
  const { bridge, maps: browse, own, page } = journey

  const picture: (kind: string) => string = (kind) =>
    `${kind}-${language}-${engine}`

  await bridge.replace({
    ...lobby,
    maps,
    factions,
    selectedMap: longTitle,
    selectedFaction: 0,
  })
  await eachSize(journey, {
    opener: own,
    texts: words.longest,
    words,
    label: picture('castle'),
  })
  await eachSize(journey, {
    opener: browse,
    texts: [longTitle],
    words,
    label: picture('map'),
  })
  await bridge.replace(savedGames)
  await eachSize(journey, {
    opener: page.getByRole('button', { name: longTitle }).first(),
    texts: [longTitle],
    words,
    label: picture('save'),
  })
  await page.context().close()
}

await forEachBrowser(
  async ({ name, browser }: { name: string; browser: Browser }) => {
    for (const language of ['en', 'fr']) await run(browser, language, name)

    console.log('PASS', name, 'choice windows fill the screen at every size')
  },
)
