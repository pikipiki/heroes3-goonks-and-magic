import { beforeEach, expect, test } from 'vitest'
import { orderCodes } from '../../web/engine/order-codes.mjs'
import { townPresses } from '../../web/town-presses.mjs'

const scene = {}
const calls = []

beforeEach(() => {
  const record =
    (name) =>
    (...values) => {
      calls.push([name, ...values])
    }

  const names = [
    'send',
    'notify',
    'onRecruit',
    'onRecruitCancelled',
    'onRecruitAll',
    'showWeeklyRecruits',
  ]

  Object.assign(scene, { state: {}, amount: 1, sheet: false })
  scene.options = {
    ...Object.fromEntries(names.map((name) => [name, record(name)])),
    getState: () => scene.state,
    getRecruitAmount: () => scene.amount,
    isSheetOpen: () => scene.sheet,
  }
})

function press(name, changes = {}) {
  Object.assign(scene, changes)
  calls.length = 0
  townPresses(scene.options)[name]()

  return [...calls]
}

const building = (key, details = {}) => ({
  id: 1,
  key,
  built: true,
  ...details,
})

const town = (...buildings) => ({ state: { mode: 'town', buildings } })

test('opens the best built guild and the market', () => {
  const { openBuilding } = orderCodes
  const guilds = town(
    building('core:mageGuild1', { id: 4 }),
    building('core:mageGuild2', { id: 5 }),
    building('core:mageGuild3', { id: 6, built: false }),
  )

  expect(press('town-guild', guilds)).toEqual([['send', openBuilding, 5]])
  expect(press('town-market')).toEqual([
    ['notify', 'Build this structure first.'],
  ])
  expect(press('town-market', town(building('marketplace')))).toEqual([
    ['send', openBuilding, 1],
  ])
  expect(press('town-guild', { state: { mode: 'map' } })).toEqual([
    ['notify', 'Build this structure first.'],
  ])
})

test('opens the fort, the forge and hires the commander', () => {
  expect(press('town-blacksmith')).toEqual([])
  expect(press('town-blacksmith', town(building('blacksmith')))).toEqual([
    ['send', orderCodes.openBuilding, 1],
  ])
  expect(press('town-fort')).toEqual([['send', orderCodes.openFort]])
  expect(press('hire-commander')).toEqual([['send', orderCodes.hireCommander]])
})

test('explains why no hero can be recruited', () => {
  const missing = [['notify', 'Construis une taverne pour recruter des héros.']]

  expect(press('recruit-heroes', town(building('tavern')))).toEqual([
    ['send', orderCodes.openBuilding, 1],
  ])
  expect(
    press('recruit-heroes', town(building('tavern', { built: false }))),
  ).toEqual(missing)
  expect(press('recruit-heroes', { state: { mode: 'map' } })).toEqual(missing)

  const forbidden = building('tavern', { built: false, state: 2 })

  expect(press('recruit-heroes', town(forbidden))).toEqual([
    ['notify', 'La taverne est interdite dans cette ville.'],
  ])
})

test('recruits a valid quantity', () => {
  const { setRecruitAmount, confirmRecruitment } = orderCodes
  const recruitUnit = { id: 2, name: 'Imp', cost: 5 }
  const state = { mode: 'recruit', turn: true, recruitUnit, recruitMaximum: 3 }

  expect(press('confirm-recruit', { state, amount: 3 })).toEqual([
    ['onRecruit', { id: 2, name: 'Imp', amount: 3 }],
    ['send', setRecruitAmount, 3],
    ['send', confirmRecruitment],
  ])

  const refusal = [['notify', 'Choisis une quantité entre 1 et 3']]

  for (const amount of [0, 4, 1.5, NaN])
    expect(press('confirm-recruit', { amount })).toEqual(refusal)

  expect(
    press('confirm-recruit', { state: { ...state, recruitUnit: null } }),
  ).toEqual(refusal)
  expect(
    press('confirm-recruit', { state: { ...state, turn: false } }),
  ).toEqual([])
})

test('chooses the largest quantity or gives up', () => {
  const { setRecruitAmount, closeRecruitment } = orderCodes

  expect(press('max-recruit')).toEqual([['send', setRecruitAmount, 0]])
  expect(press('max-recruit', { state: { recruitMaximum: 9 } })).toEqual([
    ['send', setRecruitAmount, 9],
  ])
  expect(press('cancel-recruit')).toEqual([
    ['onRecruitCancelled'],
    ['send', closeRecruitment],
  ])
  expect(press('confirm-recruit-all')).toEqual([['onRecruitAll']])
})

test('shows the recruits of the week when nothing else is open', () => {
  expect(press('weekly-recruits', { state: { mode: 'map' } })).toEqual([
    ['showWeeklyRecruits'],
  ])
  expect(press('weekly-recruits', { state: { mode: 'menu' } })).toEqual([])
  expect(
    press('weekly-recruits', { state: { mode: 'map' }, sheet: true }),
  ).toEqual([])
})
