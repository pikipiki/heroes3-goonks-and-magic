import { mountMaterialFixture } from './native-material-fixtures.mts'
import { afterEach, expect, it } from 'vitest'
import {
  createMaterialElement,
  detachMaterialPanel,
  isMaterialNodeAlive,
} from '../../src/providers/material/runtime.mjs'

const observersSettled = () =>
  new Promise<void>((resolve) => queueMicrotask(resolve))

afterEach(() => document.body.replaceChildren())

it('retains the rendered content of a panel until it returns', async () => {
  const owner = document.createElement('section')
  const panel = document.createElement('div')
  const save = createMaterialElement('button')

  mountMaterialFixture(panel, '<p>Seats</p>')
  owner.append(panel, save)
  document.body.append(owner)
  await observersSettled()

  detachMaterialPanel(panel, owner)
  detachMaterialPanel(save, owner)
  await observersSettled()

  if (panel.firstElementChild === null) {
    throw new Error('Expected fixture value')
  }

  expect(isMaterialNodeAlive(panel.firstElementChild)).toBe(true)
  expect(panel.textContent).toBe('Seats')

  owner.append(panel, save)
  await observersSettled()
  panel.remove()
  await observersSettled()

  expect(isMaterialNodeAlive(panel)).toBe(false)
  expect(panel.textContent).toBe('')
})

it('releases a retained panel with its owner', async () => {
  const owner = document.createElement('section')
  const panel = document.createElement('div')

  mountMaterialFixture(panel, '<p>Seats</p>')
  owner.append(panel)
  document.body.append(owner)
  detachMaterialPanel(panel, owner)
  await observersSettled()

  expect(panel.textContent).toBe('Seats')

  owner.remove()
  await observersSettled()

  expect(isMaterialNodeAlive(panel)).toBe(false)
  expect(panel.textContent).toBe('')
})
