import assert from 'node:assert/strict'
import {
  inEachBrowser,
  openPageBridge,
  playerLanguage,
  untilAccepted,
  visibleBox,
} from './page-bridge-fixture.mjs'

const markup = `<script>
const atlas=document.createElement("canvas");atlas.width=768;atlas.height=96;atlas.getContext("2d").fillRect(0,0,768,96);
window.goonkArtifactAtlas=atlas;window.goonkArtifactIds=new Map([[1,0]]);
const splitWords=node=>{const text=node.firstChild;if(text?.nodeType!==Node.TEXT_NODE)return[];
 return[...text.textContent.matchAll(/\\S+/g)].filter(match=>{const range=document.createRange();range.setStart(text,match.index);range.setEnd(text,match.index+match[0].length);return range.getClientRects().length>1;}).map(match=>match[0]);};
addEventListener("inspect",()=>{const names=[...document.querySelectorAll("[role=dialog] button strong,[role=dialog] article h3")];reportPageCall("words",[names.length,names.flatMap(splitWords)]);});
</script>`
const hero = {
  mode: 'hero',
  turn: true,
  heroName: 'Assis',
  heroId: 1,
  resources: [1, 2, 3, 4, 5, 6, 200],
  day: 19,
  heroWindow: {
    owned: true,
    name: 'Assis',
    className: 'Heretic',
    level: 3,
    mana: 3,
    manaLimit: 10,
    primarySkills: [3, 1, 3, 1],
    portrait: { x: 0, y: 0, w: 58, h: 64 },
    slots: Array.from({ length: 19 }, (_, slot) => ({ slot })),
    backpack: [{ slot: 19, allowed: false }],
  },
}
const equipment = {
  2: {
    name: 'Amulet',
    icon: 1,
    description: 'Increases the hero’s primary skills.',
    movable: true,
  },
  17: { name: 'Spell Book', icon: 1, movable: false },
}
const heroWith = (...filled) => ({
  ...hero,
  heroWindow: {
    ...hero.heroWindow,
    slots: hero.heroWindow.slots.map(({ slot }) => ({
      slot,
      ...(filled.includes(slot) ? equipment[slot] : {}),
    })),
  },
})
const adventureBook = {
  mana: 5,
  page: 0,
  pages: 1,
  school: -1,
  inCombat: false,
  combatSpells: false,
  spells: [],
}
const previewBook = {
  ...adventureBook,
  combatSpells: true,
  spells: [
    {
      id: 15,
      name: 'Magic Arrow',
      cost: 5,
      level: 1,
      enabled: true,
      description: 'Combat spell preview',
    },
  ],
}
const battleSpell = (id, name, cost, level, target, description) => ({
  id,
  name,
  cost,
  level,
  target,
  description,
  enabled: true,
})
const battleBook = {
  ...previewBook,
  inCombat: true,
  heroSpellPower: { original: 17, effective: 7, interference: true },
  spells: [
    battleSpell(
      17,
      'Lightning Bolt',
      10,
      2,
      'enemy',
      'Causes a bolt of lightning to strike the selected enemy unit.',
    ),
    battleSpell(
      19,
      'Chain Lightning',
      24,
      4,
      'enemy',
      'Lightning jumps between targets.',
    ),
    battleSpell(38, 'Resurrection', 20, 4, 'ally', 'Restores lost creatures.'),
  ],
}

async function openScene(browser) {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    storageState: playerLanguage('en'),
  })
  const bridge = await openPageBridge(page, { markup })
  const book = page.getByRole('dialog', { name: 'Spellbook' })
  return {
    page,
    bridge,
    book,
    close: page.getByRole('button', { name: 'Close', exact: true }),
    adventure: book.getByRole('tab', { name: 'Adventure spells' }),
    combat: book.getByRole('tab', { name: 'Combat spells' }),
    power: book.getByText(/17 → 7/),
    show: (spellbook) =>
      bridge.state({ ...heroWith(2, 17), mode: 'spellbook', spellbook }),
    lastCommand: async () => {
      await bridge.settle()
      return bridge.commands().at(-1)
    },
  }
}

const insideScreen = (box, size) =>
  box.x >= -1 &&
  box.y >= 0 &&
  box.right <= size.width + 1 &&
  box.bottom <= size.height + 1

async function checkOpening(scene) {
  const { page, bridge, show, adventure, combat, lastCommand } = scene
  await bridge.state(heroWith(2))
  await bridge.state(heroWith(2, 17))
  await page.getByRole('button', { name: /Spell Book/ }).tap()
  assert.deepEqual(
    (await lastCommand()).slice(0, 2),
    [62, 17],
    'One tap opens the native book',
  )
  await show(adventureBook)
  await adventure.waitFor()
  await combat.tap()
  assert.deepEqual((await lastCommand()).slice(0, 2), [70, 1])
}

async function checkPreview(scene) {
  const { page, show, book, close, adventure, combat } = scene
  await show(previewBook)
  const view = book.getByRole('button', { name: /View spell/ })
  await view.waitFor()
  for (const size of [
    { width: 390, height: 844 },
    { width: 844, height: 390 },
    { width: 568, height: 320 },
  ]) {
    await page.setViewportSize(size)
    for (const control of [close, adventure, combat, view])
      await untilAccepted(
        () => visibleBox(control, 'Spell book control'),
        (box) =>
          box.width >= 44 &&
          box.height >= 44 &&
          box.x >= 0 &&
          insideScreen(box, size),
        `${control} remains accessible at ${size.width}`,
      )
  }
}

async function checkBattleBook({ page, bridge, show, book, power }) {
  await show(battleBook)
  for (const size of [
    { width: 320, height: 568 },
    { width: 390, height: 844 },
    { width: 568, height: 320 },
    { width: 844, height: 390 },
    { width: 768, height: 1024 },
    { width: 1024, height: 768 },
    { width: 1180, height: 820 },
  ]) {
    await page.setViewportSize(size)
    await untilAccepted(
      () => visibleBox(book, 'Spell book'),
      (box) => box.width <= size.width + 1,
      'The book follows the viewport',
    )
    await untilAccepted(
      () => visibleBox(power, 'Effective power'),
      (box) => insideScreen(box, size),
      'Effective power stays visible',
    )
    await bridge.emit('inspect')
    assert.deepEqual(
      bridge.reported('words').at(-1),
      [4, []],
      `Readable spell words at ${size.width}`,
    )
    const before = await book.ariaSnapshot({ mode: 'ai' })
    for (let update = 0; update < 30; update += 1) await show(battleBook)
    assert.equal(
      await book.ariaSnapshot({ mode: 'ai' }),
      before,
      'Identical updates keep every element',
    )
  }
}

async function checkReturn(scene) {
  const { page, bridge, show, power, adventure, close, lastCommand } = scene
  const restored = { ...battleBook.heroSpellPower, effective: 17 }
  await show({ ...battleBook, heroSpellPower: restored })
  assert.equal(await power.count(), 0)
  await show({ ...battleBook, inCombat: false, heroSpellPower: restored })
  await adventure.tap()
  assert.deepEqual((await lastCommand()).slice(0, 2), [70, 0])
  await close.tap()
  assert.equal((await lastCommand())[0], 0)
  await bridge.state(heroWith(2, 17))
  await page.getByRole('dialog', { name: 'Hero equipment' }).waitFor()
}

await inEachBrowser(async ({ name, browser }) => {
  const scene = await openScene(browser)
  await checkOpening(scene)
  await checkPreview(scene)
  await checkBattleBook(scene)
  await checkReturn(scene)
  assert.deepEqual(scene.bridge.errors, [])
  console.log(
    'PASS',
    name,
    'one-tap book opening, adventure/combat lists and return to equipment',
  )
})
