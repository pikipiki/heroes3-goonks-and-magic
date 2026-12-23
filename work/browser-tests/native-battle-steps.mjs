import { mapName } from './native-game.mjs'

const tile = 32

export const castle = {
  subtype: 'core:castle',
  template: { animation: 'AVCCAST0.DEF' },
  options: {
    name: 'Castellatus',
    buildings: {
      allOf: [
        'core:villageHall',
        'core:tavern',
        'core:fort',
        'core:dwellingLvl1',
        'core:blacksmith',
      ],
    },
  },
}
export const hero = (army, options = {}) => ({
  x: 8,
  y: 9,
  options: {
    type: 'core:christian',
    army: army.map(([creature, amount]) => ({
      type: `core:${creature}`,
      amount,
    })),
    ...options,
  },
})
export const guard = (amount) => ({ x: 12, y: 9, options: { amount } })
export const magician = {
  spellBook: ['core:magicArrow'],
  artifacts: { spellbook: 'core:spellBook' },
}

export const actionsOf = (page) =>
  page.getByRole('navigation', { name: 'Game actions' })
export const action = (page, name) =>
  actionsOf(page).getByRole('button', { name, exact: true })
export async function chooseMore(page, name) {
  await action(page, 'More actions').tap()
  await page.getByRole('menuitem', { name, exact: true }).tap()
}

export async function startAdventure(game) {
  const { page } = game
  await page.getByRole('button', { name: 'New adventure' }).tap()
  await page.getByRole('button', { name: /Browse maps/u }).tap()
  await page.getByRole('button', { name: new RegExp(mapName, 'u') }).tap()
  await page.getByRole('button', { name: 'Start adventure' }).tap()
  await game.reach('The map', ({ mode, turn }) => mode === 'map' && turn)
  await actionsOf(page).waitFor()
}

export function pointTo(column, row) {
  return ({ mapOverview: { view, viewport } }) => {
    const middle = {
      column: viewport.x + Math.ceil((view.w / 2 - tile / 2) / tile),
      row: viewport.y + Math.ceil((view.h / 2 - tile / 2) / tile),
    }
    return [
      view.x + view.w / 2 + (column - middle.column) * tile,
      view.y + view.h / 2 + (row - middle.row) * tile,
      4,
    ]
  }
}

export async function reachPlacement(game, target = () => [433, 281, 4]) {
  await game.command(29, 3)
  await game.command(6)
  await game.settle()
  await game.prepare({ pointer: target(game.state()) })
  await game.reach('The path', ({ hasPath }) => hasPath)
  await game.command(2)
  await game.reach('The battle', ({ mode }) => mode === 'battle')
  await game.command(15)
  return game.reach(
    'The first turn',
    (state) => state.canEndTactics || (state.round > 0 && state.canAct),
  )
}

export async function meetGuard(game) {
  const { canEndTactics } = await reachPlacement(game)
  if (canEndTactics) await game.command(35)
  await myTurn(game)
}

export const myTurn = (game, accepted = () => true) =>
  game.reach(
    'Your turn',
    (state) =>
      state.mode === 'battle' &&
      state.round > 0 &&
      state.canAct &&
      accepted(state),
  )

export async function endTurn(game, act) {
  const turn = game.turns()
  await act()
  return myTurn(game, () => game.turns() > turn)
}

export async function reachCommander(game, first) {
  let state = first
  while (!state.activeUnit.commander)
    state = await endTurn(game, () =>
      actionsOf(game.page)
        .getByRole('button', { name: /Defend$/u })
        .tap(),
    )
  return state
}
