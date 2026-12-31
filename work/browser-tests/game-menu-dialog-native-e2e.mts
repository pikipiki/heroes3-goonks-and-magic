import assert from 'node:assert/strict'
import { eventually, focusedElement } from './engine-bridge-fixture.mjs'
import { startAdventure } from './native-battle-steps.mjs'
import { openNativeGame } from './native-game.mjs'

import type { Locator, Page } from 'playwright-core'
import type {
  MenuGame,
  MenuState,
} from './game-menu-dialog-native-e2e.types.mjs'

const portrait = { width: 360, height: 740 }
const landscape = { width: 716, height: 279 }
const button: (scope: Page | Locator, name: string) => Locator = (
  scope,
  name,
) => scope.getByRole('button', { name, exact: true })
const automatic = 'SAVES/Goonk-auto'

async function openMenu({ page }: MenuGame): Promise<Locator> {
  await button(page, 'Game menu').tap()
  const menu = page.getByRole('dialog')
  await menu.getByRole('heading', { name: 'Heroes Goonk' }).waitFor()
  assert.equal(await menu.count(), 1, 'A single dialog is open')
  assert.match(await focusedElement(page), /"(?!Game menu)/u)
  return menu
}

async function assertClosed({ page }: MenuGame, menu: Locator): Promise<void> {
  await menu.waitFor({ state: 'hidden' })
  assert.match(await focusedElement(page), /button "Game menu"/u)
}

async function checkNestedList(game: MenuGame, menu: Locator): Promise<void> {
  const { page } = game
  await button(menu, 'Settings').tap()
  await menu.getByRole('combobox', { name: 'Language' }).tap()
  const list = page.getByRole('listbox')
  await list.waitFor()
  await page.keyboard.press('Escape')
  await list.waitFor({ state: 'hidden' })
  await menu.getByRole('heading', { name: 'Settings' }).waitFor()
  await button(menu, 'Back').tap()
  await menu.getByRole('heading', { name: 'Heroes Goonk' }).waitFor()
}

async function checkMenu(
  game: MenuGame,
  { save }: { save: boolean },
): Promise<void> {
  const menu = await openMenu(game)
  await checkNestedList(game, menu)
  if (save) {
    await button(menu, 'Save').tap()
    await menu.getByText('Game saved.').waitFor()
  }
  await button(menu, 'Close').tap()
  await assertClosed(game, menu)
  await openMenu(game)
  await game.page.keyboard.press('Escape')
  await assertClosed(game, menu)
}

async function returnToSaves(game: MenuGame): Promise<void> {
  const menu = await openMenu(game)
  await button(menu, 'New game').tap()
  await button(menu, 'Return to main menu').tap()
  await game.reach('The main menu', ({ mode }) => mode === 'menu')
  await button(game.page, 'Load game').tap()
}

const listed: (state: MenuState) => boolean | undefined = ({ mode, maps }) =>
  mode === 'load' && maps?.some(({ file }) => file === automatic)

async function checkKeptSave(game: MenuGame): Promise<void> {
  const { page } = game
  await returnToSaves(game)
  await game.reach('The automatic save', listed)
  const remove = button(page, 'Delete autosave')
  await remove.tap()
  const question = page.getByRole('dialog', { name: 'Autosave' })
  await question.waitFor()
  assert.equal(await page.getByRole('dialog').count(), 1)
  await button(question, 'Cancel').tap()
  await question.waitFor({ state: 'hidden' })
  await eventually(
    () => remove.isEnabled(),
    Boolean,
    'The save can be deleted again',
  )
  await game.settle()
  assert(listed(game.state()), 'The save is kept')
  await button(page, 'Load game').tap()
  await game.reach('The saved map', ({ mode }) => mode === 'map')
}

for (const kind of ['chromium', 'webkit']) {
  const game: MenuGame = await openNativeGame(kind, {
    viewport: portrait,
    changes: {},
  })
  const prompts: string[] = []
  game.page.on('dialog', (prompt) => {
    prompts.push(prompt.type())
    return prompt.dismiss()
  })
  try {
    await startAdventure(game)
    const { resources } = game.state()
    await checkMenu(game, { save: true })
    await game.page.setViewportSize(landscape)
    await button(game.page, 'More actions').tap()
    await game.page.getByRole('menuitem', { name: 'Towns' }).tap()
    await game.reach('The town', ({ mode }) => mode === 'town')
    await checkMenu(game, { save: false })
    assert.deepEqual(game.state().resources, resources, 'Menus change nothing')
    await game.page.setViewportSize(portrait)
    await checkKeptSave(game)
    assert.deepEqual(prompts, [], 'No browser prompt')
    game.finish()
    console.log('PASS', kind, 'menu, nested list, focus and kept save')
  } finally {
    await game.close()
  }
}
