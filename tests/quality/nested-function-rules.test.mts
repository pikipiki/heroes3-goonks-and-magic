import { expect, it } from 'vitest'
import { readabilityProblems } from './readability.mts'

const FILE = 'src/browser/lobby-player-choices.mts'

it.each([
  [
    'a calculation on values of the function around it',
    `export function createChoices() {
  let players = readPlayers()

  function isWaiting(choice) {
    return players.has(choice)
  }

  function settle(choices) {
    players = readPlayers()
    show(choices.filter(isWaiting))
  }

  return { settle }
}`,
  ],
  [
    'a function that reads nothing around it',
    `export function createRequests() {
  function changeLanguage(language) {
    setLanguage(language)
  }

  return { changeLanguage }
}`,
  ],
  [
    'a short constant function',
    `export function showRows(entries) {
  const rows = readRows(entries)
  const nameOf = (id) => rows.get(id)

  show(nameOf(1))
}`,
  ],
  [
    'a function that only calls itself',
    `export function start() {
  function visit(node) {
    node.children.forEach(visit)
  }

  visit(root)
}`,
  ],
])('asks to move out %s', (_name, code) => {
  expect(readabilityProblems(code, FILE)).toEqual(['goonk/outerFunctions'])
})

it.each([
  [
    'depends on a parameter',
    `export function createOrders(send) {
  function numberOf(order) {
    return send(order)
  }

  show(numberOf(1))
}`,
  ],
  [
    'changes a value of the function around it',
    `export function createCounter() {
  let count = 0

  function next() {
    count += 1

    return count
  }

  show(next())
}`,
  ],
  [
    'is given to someone else',
    `export function createStore() {
  const state = createState()

  function read() {
    return state.value
  }

  return { read }
}`,
  ],
  [
    'acts on the state of the function around it',
    `export function createMenu() {
  const state = createState()

  function close() {
    state.publish(null)
  }

  close()
}`,
  ],
  [
    'needs many values',
    `export function createView() {
  const first = readFirst()
  const second = readSecond()
  const third = readThird()

  function sum() {
    return first + second + third
  }

  show(sum())
}`,
  ],
  [
    'can be replaced later',
    `export function createWatch() {
  let stop = () => {}

  stop = watch()
  stop()
}`,
  ],
  ['is already outside', 'export function start() {}'],
])('keeps a function that %s', (_name, code) => {
  expect(readabilityProblems(code, FILE)).toEqual([])
})

it('leaves the functions of a test alone', () => {
  const code = `it('starts', () => {
  function open() {}

  open()
})`

  expect(readabilityProblems(code, 'src/utils/view.test.ts')).toEqual([])
})
