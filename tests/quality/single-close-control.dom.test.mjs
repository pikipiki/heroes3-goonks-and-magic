import { afterEach, expect, it, vi } from 'vitest'
import { screen } from 'storybook/test'

vi.hoisted(() => {
  HTMLImageElement.prototype.decode ||= () => Promise.resolve()
})

import { mountHostedCastles } from '../../web/hosted-castles.mjs'
import { createTownServices } from '../../web/town-services.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { setupArmyEquipment } from './hero-equipment-army-fixtures.mjs'
import { armyState } from './hero-equipment-variant-fixtures.mjs'

const exits = /^(back|retour|close|fermer)/i

afterEach(() => {
  installScreenComponents().dispose()
  document.body.replaceChildren()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

it('closes the hero army with its single cross', () => {
  const { equipment, command } = setupArmyEquipment()

  equipment.update(
    armyState([{ id: 2, name: 'Archer', count: 10 }], { owned: true }),
  )
  screen.getByRole('button', { name: /^Armée/ }).click()
  screen.getByRole('button', { name: exits }).click()

  expect(command).toHaveBeenLastCalledWith(63)
})

it('leaves the blacksmith with its single cross', () => {
  const root = document.createElement('div')

  root.id = 'mobile-app'

  const play = document.createElement('div')

  play.className = 'mobile-play'
  root.append(play)
  document.body.append(root)

  const command = vi.fn()

  createTownServices({ root, command }).update({
    mode: 'dialog',
    dialogKind: 'blacksmith',
    blacksmith: { unit: { name: 'Ballista' }, cost: 2500, canBuy: true },
  })
  screen.getByRole('button', { name: exits }).click()

  expect(command).toHaveBeenCalledWith(0)
})

it('closes the hosted castle picker with its single cross', () => {
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.setAttribute('open', '')
  }
  HTMLDialogElement.prototype.close = function close() {
    this.removeAttribute('open')
  }

  const root = document.createElement('section')

  document.body.append(root)

  const castles = mountHostedCastles(root, false, vi.fn())
  const castle = { id: 0, key: 'core:castle', name: 'Castle' }

  castles.update({
    castles: [[castle, { id: 9, key: 'goonk:goonk', name: 'Goonk' }]],
    seats: [{ color: 0, human: true, computer: true }],
    fixedCastles: [],
  })
  castles.activate(screen.getByRole('button', { name: /Starting faction/ }))

  expect(screen.getByRole('dialog')).toBeTruthy()

  castles.activate(screen.getByRole('button', { name: exits }))

  expect(screen.queryByRole('dialog')).toBeNull()
})
