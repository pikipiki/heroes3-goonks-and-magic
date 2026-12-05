import { expect, it } from 'vitest'
import { setupArmyEquipment } from './hero-equipment-army-fixtures.mjs'

it.each(['en', 'fr'])(
  'keeps army inspection available while native ownership or turn prevents changes in %s',
  (language) => {
    const { panel, equipment, command, onManage, onUpgradeAll } =
      setupArmyEquipment(language)
    const makeState = (owned, turn, slots) => ({
      mode: 'hero',
      turn,
      heroWindow: { id: 5, name: 'Orrin', owned },
      armies: [{ id: 5, name: 'Orrin', slots }],
    })
    const pikeman = { id: 1, name: 'Pikeman', count: 1 }
    const archer = { id: 2, name: 'Archer', count: 4 }
    const slot = (number) => panel.querySelector(`[data-army-slot="${number}"]`)
    const split = () => panel.querySelector('#hero-army-split')
    const manage = () => panel.querySelector('[data-hero-manage-troops]')
    const inspect = () => panel.querySelector('[data-hero-army-details]')

    equipment.update(makeState(false, true, [pikeman, archer]))
    panel.querySelector('[data-hero-tab=army]').click()
    slot(0).click()
    expect(manage()).toBeNull()
    expect(split().disabled).toBe(true)
    expect(inspect().disabled).toBe(false)
    inspect().click()
    expect(command).toHaveBeenCalledExactlyOnceWith(41, 5, 0)
    command.mockClear()

    equipment.update(makeState(true, false, [pikeman, archer]))
    panel.querySelector('[data-hero-tab=skills]').click()
    panel.querySelector('[data-hero-tab=army]').click()
    slot(0).click()
    expect(manage().disabled).toBe(true)
    expect(split().disabled).toBe(true)
    slot(1).click()
    expect(inspect().disabled).toBe(false)
    expect(command).not.toHaveBeenCalled()
    expect(onManage).not.toHaveBeenCalled()
    expect(onUpgradeAll).not.toHaveBeenCalled()

    equipment.update(makeState(true, true, [pikeman, archer]))
    expect(manage().disabled).toBe(false)
    expect(split().disabled).toBe(false)
    manage().click()
    expect(onManage).toHaveBeenCalledExactlyOnceWith(5, 1)

    equipment.update(makeState(true, true, []))
    expect(inspect().disabled).toBe(true)
    expect(manage().disabled).toBe(true)
    expect(split().disabled).toBe(true)
    expect(slot(1).getAttribute('aria-label')).toBe(
      language === 'fr' ? 'Emplacement libre #2' : 'Empty slot #2',
    )
  },
)
