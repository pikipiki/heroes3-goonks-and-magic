import { screen, within } from 'storybook/test'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createHillFort } from '../../web/hill-fort.mjs'
import { localeSession } from '../../web/locale-state.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { playerControls } from './mobile-user-fixtures.mjs'

const windowToken = 7

const goldOnly = (gold) => [0, 0, 0, 0, 0, 0, gold]

const unit = (slot, name, gold, change = {}) => ({
  slot,
  name,
  count: 4,
  available: true,
  targetName: `Elite ${name}`,
  cost: goldOnly(gold),
  rect: { x: 10 * slot, y: 20, w: 58, h: 64 },
  ...change,
})

const quote = {
  title: 'Hill Fort',
  hash: 41,
  armyId: 5,
  units: [
    unit(0, 'Pikeman', 100),
    unit(1, 'Archer', 300),
    unit(2, 'Angel', 0, { available: false }),
  ],
}
const actions = { upgrade: 1, close: 2 }
const source = { width: 800, height: 600 }
let game
let view
let engine
let drawImage

beforeEach(() => {
  localeSession.language = 'en'
  drawImage = vi.fn()
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    drawImage,
  })
  engine = vi.fn()

  const root = document.createElement('main')

  root.innerHTML = '<div class="mobile-play"></div>'
  document.body.append(root)
  game = {
    mode: 'dialog',
    windowToken,
    turn: true,
    resources: goldOnly(1000),
  }
  view = createHillFort({ root, command: engine })
})

afterEach(() => {
  view.update({})
  vi.restoreAllMocks()
  installScreenComponents().dispose()
  document.body.replaceChildren()
})

function answer({ hillFort = quote, operation } = {}) {
  view.update({ ...game, hillFort, hillFortOperation: operation })
  view.paint(source)
}

function openFort() {
  answer()

  const fort = screen.getByRole('region', { name: 'Hill Fort' })

  return { fort, player: playerControls(fort) }
}

const troop = (fort, name) =>
  within(fort).getByRole('checkbox', { name, exact: true })

it('upgrades the chosen troops once the player confirms the quote', async () => {
  const { fort, player } = openFort()

  expect(drawImage).toHaveBeenCalledTimes(quote.units.length)
  expect(troop(fort, 'Angel').disabled).toBe(true)

  await player.user.click(troop(fort, 'Archer'))
  await player.press('Upgrade')

  expect(within(fort).getByText('Confirm upgrades')).toBeTruthy()
  expect(engine).not.toHaveBeenCalled()

  await player.press('Confirm')

  expect(engine).toHaveBeenCalledExactlyOnceWith(
    actions.upgrade,
    0b10,
    quote.hash,
    windowToken,
  )

  const { hash, armyId } = quote
  const operation = { hash, armyId, status: 'done', completedSteps: 1 }

  answer({ hillFort: { ...quote, hash: 42 }, operation })

  expect(within(fort).getByText('Stacks upgraded: 1')).toBeTruthy()
  expect(troop(fort, 'Archer').checked).toBe(false)
})

it('refuses an upgrade that costs more than the player owns', async () => {
  game.resources = goldOnly(350)

  const { fort, player } = openFort()

  await player.press('Check all')

  expect(within(fort).getByText('Not enough resources')).toBeTruthy()
  expect(player.button('Upgrade').disabled).toBe(true)

  await player.press('Upgrade')

  expect(engine).not.toHaveBeenCalled()

  await player.user.click(troop(fort, 'Archer'))

  expect(within(fort).queryByText('Not enough resources')).toBeNull()
  expect(player.button('Upgrade').disabled).toBe(false)
})

it('leaves the fort without buying anything', async () => {
  const { fort, player } = openFort()

  await player.press('Check all')
  await player.press('Upgrade')
  await player.press('Cancel')

  expect(within(fort).getByText('Stacks selected: 2')).toBeTruthy()

  await player.press(/^Close/u)

  expect(engine).toHaveBeenCalledExactlyOnceWith(
    actions.close,
    0,
    0,
    windowToken,
  )

  view.update({ mode: 'map' })

  expect(fort.isConnected).toBe(false)
})

it('waits for a late answer and gives the choice back after an interruption', async () => {
  const { fort, player } = openFort()

  await player.press('Check all')
  await player.press('Upgrade')
  await player.press('Confirm')

  expect(within(fort).getByText('Upgrading…')).toBeTruthy()

  answer()

  expect(within(fort).getByText('Upgrading…')).toBeTruthy()
  expect(player.button('Confirm').disabled).toBe(true)

  await player.press('Confirm')

  expect(engine).toHaveBeenCalledTimes(1)

  const { hash, armyId } = quote
  const operation = { hash, armyId, status: 'failed', completedSteps: 1 }

  answer({ operation })

  expect(
    within(fort).getByText('Upgrade interrupted. Stacks upgraded: 1'),
  ).toBeTruthy()
  expect(player.button('Check all').disabled).toBe(false)

  await player.user.click(troop(fort, 'Pikeman'))

  expect(player.button('Upgrade').disabled).toBe(false)
})

it('refuses a quote whose content is not usable', () => {
  const { hash } = quote
  const [troopQuote] = quote.units

  for (const hillFort of [
    'closed',
    { hash: 'late', units: [] },
    { hash },
    { hash, units: [null] },
    { hash, units: [{ ...troopQuote, slot: 'first' }] },
    { hash, units: [{ ...troopQuote, cost: 100 }] },
  ])
    expect(() => view.update({ ...game, hillFort })).toThrow(
      'Invalid hill fort quote',
    )

  expect(screen.queryByRole('region', { name: 'Hill Fort' })).toBeNull()
})

it('needs the window of the game to send an order', () => {
  expect(() =>
    view.update({ ...game, windowToken: undefined, hillFort: quote }),
  ).toThrow('Missing hill fort window')
})

it('describes limited troops and pictures without a place', async () => {
  const hillFort = {
    ...quote,
    units: [
      unit(0, 'Pikeman', 0, { limited: true }),
      unit(1, 'Archer', 0, { rect: undefined }),
      unit(2, 'Angel', 0, { rect: { x: 1, y: 1, w: 5, h: 0 } }),
      unit(3, 'Monk', 0, { available: false, limited: true }),
    ],
  }

  answer({ hillFort })
  answer({ hillFort })

  expect(drawImage).toHaveBeenCalledTimes(4)

  const fort = screen.getByRole('region', { name: 'Hill Fort' })
  const player = playerControls(fort)

  await player.press('Check all')

  expect(troop(fort, 'Monk').checked).toBe(false)

  await player.user.click(troop(fort, 'Pikeman'))
  await player.user.click(troop(fort, 'Pikeman'))

  expect(troop(fort, 'Pikeman').checked).toBe(true)

  await player.press('Uncheck all')

  expect(troop(fort, 'Pikeman').checked).toBe(false)
})

it.each([
  ['changed', 'The quote changed. Review the current selection.'],
  ['done', 'Stacks upgraded: 0'],
])('announces an order that ended as %s', async (status, receipt) => {
  const { fort, player } = openFort()

  await player.press('Check all')
  await player.press('Upgrade')
  await player.press('Confirm')

  const { hash, armyId } = quote

  answer({ operation: { hash, armyId, status } })

  expect(within(fort).getByText(receipt)).toBeTruthy()
})

it('ignores foreign buttons and everything pressed after leaving', async () => {
  const { fort, player } = openFort()
  const extra = document.createElement('button')

  extra.textContent = 'Foreign'
  fort.append(extra)
  extra.click()

  const close = player.button(/^Close/u)

  troop(fort, 'Archer').click()
  view.update({})
  close.click()

  expect(engine).not.toHaveBeenCalled()
  expect(view.paint(source)).toBe(false)
  expect(fort.isConnected).toBe(false)
})

it('waits when another player is active', () => {
  game.turn = false
  answer({ hillFort: { ...quote, units: [] } })

  const fort = screen.getByRole('region', { name: 'Hill Fort' })

  expect(playerControls(fort).button('Upgrade').disabled).toBe(true)
})
