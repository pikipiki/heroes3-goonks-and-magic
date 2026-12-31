import { expect, it } from 'vitest'
import { screen } from 'storybook/test'
import { setupArmyEquipment } from './hero-equipment-army-fixtures.mts'
import { playerControls } from './mobile-user-fixtures.mts'

function deliverDeferredControl(
  panel: HTMLElement,
  oldControl: HTMLElement,
): void {
  const currentControl = oldControl.cloneNode(false)

  if (
    !(currentControl instanceof HTMLButtonElement) &&
    !(currentControl instanceof HTMLInputElement)
  ) {
    throw new Error('Missing deferred form control')
  }

  currentControl.disabled = false
  panel.append(currentControl)

  try {
    currentControl.click()
  } finally {
    currentControl.remove()
  }
}

it('rechecks the army and selected stack for deferred commands', async () => {
  const { panel, equipment, command, onManage, onUpgradeAll } =
    setupArmyEquipment('en')
  const snapshot = {
    mode: 'hero',
    turn: true,
    heroWindow: { id: 5, name: 'Orrin', owned: true },
    armies: [{ id: 5, slots: [{ id: 1, name: 'Pikeman', count: 10 }] }],
  }

  equipment.update(snapshot)

  const player = playerControls(panel)

  await player.press('Army · 1')
  await player.press('Pikeman × 10')
  await player.user.click(screen.getByRole('checkbox', { name: 'Split' }))

  const previous = {
    upgrade: player.button('Upgrade all'),
    manage: player.button('Manage troop'),
    details: player.button('🔍 Details'),
    split: screen.getByRole('checkbox', { name: 'Split' }),
    increment: player.button('Increase quantity'),
  }

  equipment.update({ ...snapshot, armies: [] })

  for (const control of [
    previous.upgrade,
    previous.manage,
    previous.details,
    previous.increment,
  ]) {
    deliverDeferredControl(panel, control)
  }

  deliverDeferredControl(panel, previous.split)

  expect(command).not.toHaveBeenCalled()
  expect(onManage).not.toHaveBeenCalled()
  expect(onUpgradeAll).not.toHaveBeenCalled()
  expect(screen.queryByRole('spinbutton')).toBeNull()
})

it('rejects a deferred combination of an artefact that is now being moved', async () => {
  const { panel, equipment, command } = setupArmyEquipment('en')
  const hero = {
    id: 5,
    name: 'Orrin',
    owned: true,
    slots: [
      { slot: 0, name: 'Helm', canAssemble: true, allowed: false },
      { slot: 1, name: '', allowed: true },
    ],
  }
  const snapshot = { mode: 'hero', turn: true, heroWindow: hero }

  equipment.update(snapshot)

  const player = playerControls(panel)

  const helm = () => player.button('Head: Helm')

  await player.user.click(helm())

  const assemble = player.button('Assemble')

  expect(assemble.disabled).toBe(false)

  equipment.update({
    ...snapshot,
    heroWindow: { ...hero, picked: { name: 'Helm' } },
  })

  expect(player.findButton('Assemble')).toBeNull()
  expect(helm().disabled).toBe(true)

  deliverDeferredControl(panel, assemble)
  deliverDeferredControl(panel, helm())

  expect(command).not.toHaveBeenCalled()
  expect(player.button(/: Empty$/u).disabled).toBe(false)
})

const armedHero = (count: number) => ({
  mode: 'hero',
  turn: true,
  heroWindow: {
    id: 5,
    name: 'Orrin',
    owned: true,
    slots: [{ slot: 0, name: 'Helm', icon: 1, artifactId: 7 }],
    backpack: [],
  },
  armies: [{ id: 5, slots: [{ id: 1, name: 'Pikeman', count }] }],
})

it('drops a delayed move once the game asks for the army sheet', async () => {
  const { panel, equipment, command } = setupArmyEquipment('en')

  equipment.update(armedHero(10))

  const player = playerControls(panel)

  await player.press('Head: Helm')

  const move = player.button('Move')

  expect(move.disabled).toBe(false)

  equipment.showArmy()
  command.mockClear()

  deliverDeferredControl(panel, move)

  expect(command).not.toHaveBeenCalled()
})

it('keeps the hero sheet up to date while a drawing holds the focus', () => {
  const { panel, equipment } = setupArmyEquipment('en')
  const drawing = document.createElementNS('http://www.w3.org/2000/svg', 'svg')

  drawing.setAttribute('tabindex', '0')
  document.body.append(drawing)
  equipment.update(armedHero(10))
  drawing.focus()

  equipment.update(armedHero(11))

  expect(playerControls(panel).button('Army · 1')).toBeTruthy()
  expect(document.activeElement).toBe(drawing)
})
