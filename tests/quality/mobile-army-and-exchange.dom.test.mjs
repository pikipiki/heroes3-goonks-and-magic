import { screen, within } from 'storybook/test'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { failImage } from './browser-signal-fixtures.mjs'
import { armySlot, statusMatching } from './mobile-user-fixtures.mjs'
import {
  closeGame,
  receiveGameState,
  openGame,
} from './mobile-game-fixtures.mjs'

let env
let root
let navigation
let scene
let player

beforeAll(async () => {
  ;({ env, root, navigation, scene, player } = await openGame({
    prepare: () => vi.stubGlobal('CSS', { escape: String }),
  }))
})

afterAll(() => closeGame(env))

const towns = [
  { index: 4, name: 'Sainte-Croix' },
  { index: 7, name: 'Steadwick' },
]
const map = { mode: 'map', turn: true, heroName: 'Catherine', towns }
const pikeman = { id: 1, name: 'Piquier', count: 8, icon: 'pikeman.png' }
const armies = [
  { id: 0, name: 'Garnison', slots: [pikeman] },
  { id: 1, name: 'Catherine', slots: [] },
]
const town = { mode: 'town', turn: true, armyTownId: 7, armies }

const sheet = () => screen.getByRole('dialog')
const closePanel = () =>
  player.user.click(within(sheet()).getByRole('button', { name: 'Fermer' }))

const receiveState = (state) => receiveGameState(env, state)

async function chooseTown(name) {
  const options = within(sheet()).getAllByRole('button', {
    name: /^(?:Sainte-Croix|Steadwick)$/u,
  })
  expect(options.map((option) => option.textContent)).toEqual(
    towns.map((entry) => entry.name),
  )
  await player.pressKey(within(sheet()).getByRole('button', { name }))
}

const notice = (message) => statusMatching(root, message)
const enterTowns = () => player.choose(navigation, 'Villes')
const openArmies = () => player.choose(navigation, 'Armées')
const startExchange = () => player.choose(navigation, 'Échanger')

it('distinguishes entering a selected castle from centering the map on it', async () => {
  receiveState(map)
  const command = env.runtime._vcmiMobileCommand
  command.mockClear()
  await enterTowns()
  await chooseTown('Steadwick')
  expect(command).toHaveBeenCalledExactlyOnceWith(5, 7, 0, 0, 0, 0)
  expect(root.dataset.sheet).toBeUndefined()

  command.mockClear()
  await player.press('Recentrer sur le château')
  await chooseTown('Sainte-Croix')
  expect(command).toHaveBeenCalledExactlyOnceWith(56, 4, 0, 0, 0, 0)
  expect(root.dataset.sheet).toBeUndefined()

  vi.advanceTimersByTime(2000)
  receiveState({ ...map, towns: [towns[1]] })
  command.mockClear()
  await enterTowns()
  expect(command).toHaveBeenCalledExactlyOnceWith(5, 7, 0, 0, 0, 0)
  expect(root.dataset.sheet).toBeUndefined()

  for (const emptyTowns of [[], undefined]) {
    receiveState(town)
    receiveState({ ...map, towns: emptyTowns })
    command.mockClear()
    await enterTowns()
    expect(within(sheet()).getByText(/Aucun élément disponible/u)).toBeTruthy()
    expect(command).not.toHaveBeenCalled()
    await closePanel()
  }
})

it('rechecks the chosen exchange partner against the current engine state', async () => {
  const partners = [
    { id: 9, name: 'Orrin' },
    { id: 13, name: 'Cuthbert' },
  ]
  const command = env.runtime._vcmiMobileCommand
  receiveState({ ...map, exchangePartners: partners })
  await startExchange()
  const obsolete = within(sheet()).getByRole('button', { name: 'Orrin' })
  receiveState({ ...map, exchangePartners: partners.slice(1) })
  command.mockClear()
  await player.pressKey(obsolete)
  expect(command).not.toHaveBeenCalled()
  expect(root.dataset.sheet).toBeUndefined()

  receiveState({ ...map, exchangePartners: partners })
  await startExchange()
  await player.pressKey(
    within(sheet()).getByRole('button', { name: 'Cuthbert' }),
  )
  expect(command).toHaveBeenCalledExactlyOnceWith(91, 13, 0, 0, 0, 0)
  expect(root.dataset.sheet).toBeUndefined()
})

it('drops an exchange choice when the turn ends before the player selects it', async () => {
  const partners = [
    { id: 9, name: 'Orrin' },
    { id: 13, name: 'Cuthbert' },
  ]
  receiveState({ ...map, exchangePartners: partners })
  await startExchange()
  const [option] = within(sheet()).getAllByRole('button', {
    name: /^(?:Orrin|Cuthbert)$/u,
  })
  expect(option.textContent).toBe('Orrin')

  receiveState({ ...map, turn: false, exchangePartners: partners })
  const command = env.runtime._vcmiMobileCommand
  command.mockClear()
  await player.pressKey(option)
  expect(command).not.toHaveBeenCalled()
  expect(root.dataset.sheet).toBeUndefined()

  receiveState({ ...map, exchangePartners: [partners[0]] })
  await startExchange()
  expect(command).toHaveBeenCalledExactlyOnceWith(91, 9, 0, 0, 0, 0)
  expect(root.dataset.sheet).toBeUndefined()
})

it('routes the hero army’s management action to native deployment on confirmation', async () => {
  receiveState(map)
  const command = env.runtime._vcmiMobileCommand
  const heroId = 7
  const initial = {
    mode: 'hero',
    turn: true,
    heroWindow: { id: heroId, name: 'Catherine', owned: true },
    armies: [{ id: heroId, name: 'Catherine', slots: [pikeman] }],
    troopDeployment: {
      heroId,
      revision: 1,
      origin: [5, 5],
      troops: [{ slot: 0, name: pikeman.name, count: 8, maximum: 7 }],
      targets: [
        { direction: 0, x: 5, y: 4, available: true },
        { direction: 1, x: 6, y: 4, available: false },
      ],
    },
  }
  receiveState(initial)
  const hero = within(root).getByRole('region', { name: 'Hero equipment' })
  await player.press(/^Armée · /u)
  await player.press('Piquier × 8')
  command.mockClear()
  await player.press('Gérer la troupe')

  const actions = screen.getByRole('dialog')
  const leave = within(actions).getByRole('button', {
    name: /Laisser sur la carte/u,
  })
  expect(leave.disabled).toBe(false)
  await player.user.click(leave)
  expect(actions.isConnected).toBe(false)
  expect(command).not.toHaveBeenCalled()

  const deployment = screen.getByRole('dialog')
  const tile = (position) =>
    within(deployment).getByRole('button', { name: position })
  const confirm = within(deployment).getByRole('button', {
    name: 'Laisser la troupe ici',
  })
  expect(confirm.disabled).toBe(true)
  expect(tile(/6, 4$/u).disabled).toBe(true)
  await player.user.click(tile(/5, 4$/u))
  await player.user.click(confirm)
  expect(command).toHaveBeenCalledExactlyOnceWith(110, heroId, 0, 1, 0, 0)

  const confirmed = structuredClone(initial)
  confirmed.troopDeployment.revision = 2
  confirmed.armies[0].slots[0].count = 7
  receiveState(confirmed)
  expect(deployment.isConnected).toBe(false)
  expect(
    within(hero).getByRole('button', { name: 'Piquier × 7' }).textContent,
  ).toContain('7')
})

it('waits for the native window token before painting the new map frame', async () => {
  vi.stubGlobal('goonkNativeWindowToken', 21)
  const context = scene.getContext('2d')
  try {
    context.drawImage.mockClear()
    receiveState({ ...map, windowToken: 20 })
    expect(context.drawImage).not.toHaveBeenCalled()

    receiveState({ ...map, windowToken: 21 })
    expect(context.drawImage).toHaveBeenCalled()
    expect(context.drawImage.mock.calls[0][0]).toBe(env.canvas)

    context.drawImage.mockClear()
    window.goonkNativeWindowToken = 22
    env.runFrame(540)
    expect(context.drawImage).not.toHaveBeenCalled()

    delete window.goonkNativeWindowToken
    env.runFrame(560)
    expect(context.drawImage).toHaveBeenCalled()
    expect(context.drawImage.mock.calls[0][0]).toBe(env.canvas)
  } finally {
    delete window.goonkNativeWindowToken
  }
})

it('uses the HD canvas for Adibou and falls back when a native portrait fails', async () => {
  receiveState(map)
  const adibou = { ...pikeman, id: 190, key: 'goonk:adibou', name: 'Adibou' }
  const nativeUnit = { ...pikeman, key: 'custom:guard', name: 'Guard' }
  const hero = { id: 7, name: 'Catherine', owned: true }
  receiveState({
    mode: 'hero',
    turn: true,
    heroWindow: hero,
    armies: [{ id: hero.id, slots: [adibou, nativeUnit] }],
  })
  await player.press(/^Armée · /u)
  const adibouCard = player.button('Adibou × 8')
  const guardCard = player.button('Guard × 8')
  expect(within(adibouCard).getByLabelText('Adibou').tagName).toBe('CANVAS')
  expect(within(adibouCard).queryByAltText(/./u)).toBeNull()
  const picture = within(guardCard).getByAltText('Guard')
  expect(picture.getAttribute('src')).toBe('/assets/sprites2x/pikeman.png')
  failImage(picture)
  expect(picture.isConnected).toBe(false)
  expect(within(guardCard).getByLabelText('Guard').tagName).toBe('CANVAS')
})

it('keeps the army panel and restores focus after the engine confirms a move', async () => {
  receiveState(town)
  await openArmies()
  const command = env.runtime._vcmiMobileCommand
  const dialog = sheet()
  const garrison = within(dialog).getByRole('region', { name: 'Garnison' })
  command.mockClear()
  await player.user.click(armySlot('Garnison', 1))
  const destination = armySlot('Catherine', 3)
  await player.user.click(destination)
  expect(command).toHaveBeenCalledExactlyOnceWith(10, 0, 0, 1, 2, 0)
  expect(dialog.getAttribute('aria-busy')).toBe('true')

  receiveState({
    ...town,
    armies: [
      { ...armies[0], slots: [] },
      { ...armies[1], slots: [null, null, pikeman] },
    ],
  })
  expect(within(dialog).getByRole('region', { name: 'Garnison' })).toBe(
    garrison,
  )
  expect(dialog.hasAttribute('aria-busy')).toBe(false)
  expect(armySlot('Catherine', 3)).toBe(destination)
  expect(document.activeElement).toBe(destination)
  expect(destination.textContent).toContain('Piquier')
  await closePanel()
})

it('reports when the engine fails to acknowledge a bulk transfer or a move', async () => {
  receiveState(town)
  await openArmies()
  const dialog = sheet()
  const command = env.runtime._vcmiMobileCommand
  command.mockClear()
  await player.press('Tout transférer : Garnison → Catherine')
  expect(command).toHaveBeenCalledExactlyOnceWith(58, 0, 1, 0, 0, 0)
  expect(dialog.getAttribute('aria-busy')).toBe('true')
  vi.advanceTimersByTime(8000)
  expect(dialog.hasAttribute('aria-busy')).toBe(false)
  expect(notice(/Vérifie les emplacements disponibles/u)).toBeTruthy()

  await player.user.click(armySlot('Garnison', 1))
  await player.user.click(armySlot('Catherine', 4))
  expect(command).toHaveBeenLastCalledWith(10, 0, 0, 1, 3, 0)
  vi.advanceTimersByTime(8000)
  expect(dialog.hasAttribute('aria-busy')).toBe(false)
  expect(notice(/Vérifie la destination/u)).toBeTruthy()
  await closePanel()
})

it('replaces the town army when the visiting hero leaves or returns', async () => {
  receiveState(town)
  await openArmies()
  const command = env.runtime._vcmiMobileCommand
  const garrison = () => within(sheet()).queryAllByRole('region')
  const [previous] = garrison()
  const troop = armySlot('Garnison', 1)
  await player.user.click(troop)
  troop.focus()
  expect(troop.getAttribute('aria-pressed')).toBe('true')
  command.mockClear()

  receiveState({ ...town, armies: [armies[0]] })

  expect(previous.isConnected).toBe(false)
  expect(garrison()).toHaveLength(1)
  expect(within(sheet()).getByText('Héros en visite')).toBeTruthy()
  expect(armySlot('Catherine', 1)).toBeNull()
  expect(player.button('Aucun héros en visite').disabled).toBe(true)
  expect(armySlot('Garnison', 1).getAttribute('aria-pressed')).toBe('false')
  expect(document.activeElement).toBe(armySlot('Garnison', 1))

  receiveState(town)

  expect(garrison()).toHaveLength(2)
  expect(within(sheet()).queryByText('Héros en visite')).toBeNull()
  expect(armySlot('Catherine', 1)).not.toBeNull()
  expect(player.button('Tout transférer : Garnison → Catherine').disabled).toBe(
    false,
  )
  expect(document.activeElement).toBe(armySlot('Garnison', 1))
  expect(command).not.toHaveBeenCalled()
  await closePanel()
})
