import { expect, it } from 'vitest'
import { setupArmyEquipment } from './hero-equipment-army-fixtures.mjs'

function deliverDeferredControl(panel, oldControl, eventType = 'click') {
  const currentControl = oldControl.cloneNode(false)
  currentControl.disabled = false
  panel.append(currentControl)
  try {
    currentControl.dispatchEvent(new Event(eventType, { bubbles: true }))
  } finally {
    currentControl.remove()
  }
}

it('rechecks the army and selected stack for deferred commands', () => {
  const { panel, equipment, command, onManage, onUpgradeAll } =
    setupArmyEquipment('en')
  const snapshot = {
    mode: 'hero',
    turn: true,
    heroWindow: { id: 5, name: 'Orrin', owned: true },
    armies: [{ id: 5, slots: [{ id: 1, name: 'Pikeman', count: 10 }] }],
  }
  equipment.update(snapshot)
  panel.querySelector('[data-hero-tab="army"]').click()
  panel.querySelector('[data-army-slot="0"]').click()
  panel.querySelector('#hero-army-split').click()

  const previous = {
    upgrade: panel.querySelector('[data-hero-upgrade-all]'),
    manage: panel.querySelector('[data-hero-manage-troops]'),
    details: panel.querySelector('[data-hero-army-details]'),
    split: panel.querySelector('#hero-army-split'),
    increment: panel.querySelector('[data-hero-split-delta="1"]'),
  }
  expect(Object.values(previous).every(Boolean)).toBe(true)
  equipment.update({ ...snapshot, armies: [] })

  for (const control of [
    previous.upgrade,
    previous.manage,
    previous.details,
    previous.increment,
  ]) {
    deliverDeferredControl(panel, control)
  }
  deliverDeferredControl(panel, previous.split, 'change')
  expect(command).not.toHaveBeenCalled()
  expect(onManage).not.toHaveBeenCalled()
  expect(onUpgradeAll).not.toHaveBeenCalled()
  expect(panel.querySelector('#hero-army-split-num')).toBeNull()
})

it('rejects a deferred combination of an artefact that is now being moved', () => {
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
  const helm = () => panel.querySelector('[data-hero-slot="0"]')
  helm().click()
  const assemble = panel.querySelector('[data-hero-combine]')
  expect(assemble.disabled).toBe(false)
  equipment.update({
    ...snapshot,
    heroWindow: { ...hero, picked: { name: 'Helm' } },
  })
  expect(panel.querySelector('[data-hero-combine]')).toBeNull()
  expect(helm().disabled).toBe(true)
  deliverDeferredControl(panel, assemble)
  deliverDeferredControl(panel, helm())
  expect(command).not.toHaveBeenCalled()
  expect(panel.querySelector('[data-hero-slot="1"]').disabled).toBe(false)
})
