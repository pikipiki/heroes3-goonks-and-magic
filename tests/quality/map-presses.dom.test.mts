import { screen, userEvent } from 'storybook/test'
import { beforeEach, expect, test } from 'vitest'
import { connectButtonPresses } from '../../web/button-presses.mjs'
import { orderCodes } from '../../web/engine/order-codes.mjs'
import { mapPresses } from '../../web/map-presses.mjs'

import { required } from '../../src/browser/required-value.mts'
import { requireFixture } from './node-fixture.mts'

import type {
  MapPressOptions,
  MapPressState,
} from '../../src/browser/map-presses.mts'

const scene: {
  state?: MapPressState
  sheet?: boolean
  options?: MapPressOptions
} = {}
const calls: unknown[][] = []
const user = userEvent.setup()
const castles = [
  { index: 3, name: 'Rampart' },
  { index: 5, name: 'Tower' },
]
const heroes = [
  { id: 20, name: 'Solmyr' },
  { id: 21, name: 'Gem' },
]

beforeEach(() => {
  const record =
    (name: string) =>
    (...values: unknown[]): void => {
      calls.push([name, ...values])
    }

  const names = [
    'send',
    'notify',
    'openSheet',
    'closeSheet',
    'forgetMove',
    'resetView',
    'showHeroArmy',
  ]
  const body = document.createElement('div')

  document.body.replaceChildren(body)
  Object.assign(scene, { state: { mode: 'map', turn: true }, sheet: false })
  scene.options = {
    ...requireFixture(
      Object.fromEntries(names.map((name) => [name, record(name)])),
      'mapPresses',
    ),
    body,
    getState: () => required(scene.state, 'map state'),
    isSheetOpen: () => required(scene.sheet, 'sheet state'),
  }
})

function press(name: string, state: Partial<MapPressState> = {}): unknown[][] {
  scene.state = { mode: 'map', turn: true, ...state }

  if (scene.options === undefined) {
    throw new Error('Missing map options')
  }

  scene.options.body.replaceChildren()
  calls.length = 0
  required(mapPresses(scene.options)[name], 'map command')()

  return [...calls]
}

async function choose(name: string): Promise<unknown[][]> {
  calls.length = 0
  await user.click(screen.getByRole('button', { name }))

  return [...calls]
}

test('opens the army of a hero', () => {
  const { selectHero, openHero } = orderCodes

  expect(press('heroes', { heroName: 'Gem' })).toEqual([
    ['closeSheet'],
    ['showHeroArmy'],
    ['send', openHero],
  ])
  expect(press('heroes', { heroes: [{ index: 2, name: 'Gem' }] })).toEqual([
    ['closeSheet'],
    ['send', selectHero, 2],
    ['showHeroArmy'],
    ['send', openHero],
  ])

  const refusal = [['notify', 'Select a hero on the map first.']]

  expect(press('heroes')).toEqual(refusal)
  expect(press('heroes', { mode: 'town', heroName: 'Gem' })).toEqual(refusal)
})

test('opens the only town or lists them', async () => {
  const { openTown } = orderCodes

  expect(press('towns', { towns: castles.slice(0, 1) })).toEqual([
    ['send', openTown, 3],
  ])

  const opened = [['openSheet', 'towns', 'Tes villes']]

  expect(press('towns')).toEqual(opened)

  if (scene.options === undefined) {
    throw new Error('Missing map options')
  }

  expect(scene.options.body.textContent).toBe('Aucun élément disponible.')
  expect(press('towns', { towns: castles })).toEqual(opened)
  expect(await choose('Tower')).toEqual([['send', openTown, 5], ['closeSheet']])
})

test('meets a hero who is still close', async () => {
  const { meetHero } = orderCodes
  const near = { exchangePartners: heroes }

  expect(press('hero-exchange')).toEqual([])
  expect(press('hero-exchange', { ...near, turn: false })).toEqual([])
  expect(press('hero-exchange', { ...near, mode: 'town' })).toEqual([])
  expect(press('hero-exchange', { exchangePartners: heroes.slice(1) })).toEqual(
    [['send', meetHero, 21]],
  )
  expect(press('hero-exchange', near)).toEqual([
    ['openSheet', 'exchange-partner', 'Choisis un héros pour l’échange'],
  ])
  expect(await choose('Gem')).toEqual([['closeSheet'], ['send', meetHero, 21]])

  scene.state = { mode: 'map', turn: true, exchangePartners: [] }

  expect(await choose('Gem')).toEqual([['closeSheet']])

  scene.state = { mode: 'map', turn: true }

  expect(await choose('Gem')).toEqual([['closeSheet']])

  scene.state = { mode: 'map', turn: false, ...near }

  expect(await choose('Gem')).toEqual([['closeSheet']])
})

test('centres the view on the hero or on a town', async () => {
  const { centerOnHero, centerOnTown, leaveWorldView } = orderCodes

  expect(press('center')).toEqual([['resetView'], ['send', centerOnHero]])
  expect(press('center', { worldView: true })).toEqual([
    ['resetView'],
    ['send', leaveWorldView],
  ])

  scene.sheet = true

  expect(press('center')).toContainEqual(['closeSheet'])
  expect(press('center-town')).toEqual([])
  expect(press('center-town', { mode: 'town', towns: castles })).toEqual([])
  expect(press('center-town', { towns: castles.slice(1) })).toEqual([
    ['resetView'],
    ['send', centerOnTown, 5],
  ])
  expect(press('center-town', { towns: castles })).toEqual([
    ['resetView'],
    ['openSheet', 'town-focus', 'Choose a castle'],
  ])
  expect(await choose('Rampart')).toEqual([
    ['send', centerOnTown, 3],
    ['closeSheet'],
  ])
})

test('moves, saves and ends the turn only during the turn', () => {
  const { moveHero, openSaveWindow, endTurn } = orderCodes

  expect(press('move')).toEqual([])
  expect(press('move', { hasPath: true })).toEqual([
    ['forgetMove'],
    ['send', moveHero],
  ])
  expect(press('save')).toEqual([
    ['send', openSaveWindow],
    ['closeSheet'],
    ['notify', 'Sauvegarde demandée : Goonk-mobile'],
  ])
  expect(press('endturn')).toEqual([['send', endTurn]])

  for (const name of ['move', 'save', 'endturn'])
    expect(press(name, { hasPath: true, turn: false })).toEqual([])
})

test('sends each pressed button to its own action', async () => {
  const root = document.createElement('section')

  const addButton = (
    label: string,
    data: Record<string, string>,
  ): HTMLButtonElement => {
    const button = document.createElement('button')

    button.textContent = label
    Object.assign(button.dataset, data)
    root.append(button)

    return button
  }

  addButton('Known', { ui: 'known' })
  addButton('Unknown', { ui: 'toString' })
  addButton('Plain', {})
  addButton('Order', { action: '20', ui: 'known' })
  addButton('Off', { ui: 'known' }).disabled = true
  root.append('Text')
  document.body.replaceChildren(root)

  const pressed: string[] = []

  connectButtonPresses({
    root,
    data: [['action', (value) => pressed.push(value)]],
    named: [{ known: () => pressed.push('known') }],
  })

  for (const button of screen.getAllByRole('button')) await user.click(button)

  await user.click(root)

  expect(pressed).toEqual(['known', '20'])
})
