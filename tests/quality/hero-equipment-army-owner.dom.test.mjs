import '@testing-library/jest-dom/vitest'
import { heroArmySlotName } from './hero-army-test-names.mts'
import { screen, userEvent } from 'storybook/test'
import { expect, it } from 'vitest'
import {
  armySlots,
  quantity,
  setupArmyEquipment,
  splitToggle,
} from './hero-equipment-army-fixtures.mjs'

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
  async ({ firstHero, otherHero }) => {
    const { equipment, command } = setupArmyEquipment('en')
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

    const amounts = () => screen.queryAllByRole('spinbutton')

    const press = (control) => userEvent.click(control)

    equipment.update(hero)
    await press(screen.getByRole('button', { name: /^Army/u }))
    await press(armySlots()[0])
    await press(splitToggle())

    expect(quantity().value).toBe('4')

    equipment.update({ mode: 'creature', turn: true, armies })
    equipment.update(hero)

    expect(splitToggle().checked).toBe(true)
    expect(quantity().value).toBe('4')

    equipment.update({ ...hero, heroWindow: otherHero })

    expect(armySlots()[0]).toHaveAccessibleName(heroArmySlotName('Griffin × 12'))
    expect(armySlots()[0].ariaPressed).toBe('false')
    expect(splitToggle().checked).toBe(false)
    expect(amounts()).toEqual([])

    await press(armySlots()[1])

    expect(command).not.toHaveBeenCalled()

    await press(armySlots()[0])
    await press(splitToggle())

    expect(quantity().value).toBe('6')

    await press(armySlots()[1])

    expect(command).toHaveBeenCalledExactlyOnceWith(11, 24, 0, 24, 1, 6)
  },
)
