import { expect, it } from 'vitest'
import { setupArmyEquipment } from './hero-equipment-army-fixtures.mjs'

it.each([
  {
    record: 'current',
    firstHero: { id: 21, name: 'Orrin' },
    otherHero: { id: 24, name: 'Christian' },
  },
  {
    record: 'legacy',
    firstHero: { name: 'Orrin' },
    otherHero: { name: 'Christian' },
  },
])(
  'preserves splitting on return and clears it when a $record snapshot changes heroes',
  ({ firstHero, otherHero }) => {
    const { panel, equipment, command } = setupArmyEquipment('en')
    const firstArmy = {
      id: 21,
      name: firstHero.name,
      slots: [{ id: 2, name: 'Archer', count: 8 }],
    }
    const otherArmy = {
      id: 24,
      name: otherHero.name,
      slots: [{ id: 3, name: 'Griffin', count: 12 }],
    }
    const armies = [firstArmy, otherArmy]
    const hero = { mode: 'hero', turn: true, heroWindow: firstHero, armies }
    const slot = (number) => panel.querySelector(`[data-army-slot="${number}"]`)
    const split = () => panel.querySelector('#hero-army-split')
    const amount = () => panel.querySelector('#hero-army-split-num')

    equipment.update(hero)
    panel.querySelector('[data-hero-tab="army"]').click()
    slot(0).click()
    split().click()
    expect(amount().value).toBe('4')

    equipment.update({ mode: 'creature', turn: true, armies })
    equipment.update(hero)
    expect(split().checked).toBe(true)
    expect(amount().value).toBe('4')

    equipment.update({ ...hero, heroWindow: otherHero })
    expect(slot(0).ariaLabel).toBe('Griffin × 12')
    expect(slot(0).ariaPressed).toBe('false')
    expect(split().checked).toBe(false)
    expect(amount()).toBeNull()
    slot(1).click()
    expect(command).not.toHaveBeenCalled()

    slot(0).click()
    split().click()
    expect(amount().value).toBe('6')
    slot(1).click()
    expect(command).toHaveBeenCalledExactlyOnceWith(11, 24, 0, 24, 1, 6)
  },
)
