import assert from 'node:assert/strict'

const banner = {
  id: 21,
  name: 'Warlord’s Banner',
  icon: 3,
  backpackSlot: 22,
  description: 'Improves the troop’s attack.',
  allowed: true,
}
const troop = {
  id: 2,
  name: 'Archer',
  slot: 0,
  count: 15,
  attack: 6,
  defense: 3,
  damageMin: 2,
  damageMax: 3,
  health: 10,
  speed: 4,
  shooter: true,
  canRemove: true,
}

function heroWithTroopEquipment(equipment) {
  const heroId = 1
  return {
    mode: 'hero',
    heroWindow: {
      id: heroId,
      name: 'Sylvia',
      owned: true,
      level: 1,
      className: 'Knight',
      mana: 10,
      manaLimit: 20,
      primarySkills: [2, 2, 1, 1],
      slots: [],
    },
    armies: [{ id: heroId, name: 'Sylvia', slots: [troop] }],
    troopEquipment: {
      heroId,
      canAct: true,
      troops: [{ ...troop, ...equipment }],
    },
  }
}

export const troopEquipmentScreenCases = [
  ['hero-troop-items-empty', { equipped: null, inventory: [] }],
  ['hero-troop-items-equip', { equipped: null, inventory: [banner] }],
  ['hero-troop-items-remove', { equipped: banner, inventory: [] }],
].map(([screen, equipment]) => [
  screen,
  heroWithTroopEquipment(equipment),
  '[data-hero-tab=army]',
  '[data-army-slot="0"] .hero-army-slot-name',
])

export async function assertTroopEquipmentScreen(page, screen, language) {
  const open = page.locator('[data-hero-troop-equipment]')
  const french = language === 'fr'
  const more = page.getByRole('button', {
    name: french ? 'Autres actions' : 'More actions',
    exact: true,
  })
  await open.or(more).filter({ visible: true }).first().waitFor()
  if (!(await open.isVisible())) {
    await more.press('Enter')
  }
  await open.tap()
  const panel = page.locator('.troop-equipment-page')
  await panel
    .getByRole('heading', {
      name: french ? 'Équipement des troupes' : 'Troop equipment',
      exact: true,
    })
    .waitFor()
  const troopSelect = panel.locator('[data-troop-select]')
  assert.equal(await troopSelect.inputValue(), '0')
  const confirm = panel.locator('[data-troop-confirm]')
  assert(await confirm.isDisabled())
  if (screen === 'hero-troop-items-equip') {
    await panel.locator(`[data-troop-item="${banner.id}"]`).press('Enter')
    assert(await confirm.isEnabled())
  } else if (screen === 'hero-troop-items-remove') {
    await panel.locator('[data-troop-remove]').press('Enter')
    assert(await confirm.isEnabled())
  } else {
    assert.equal(await panel.locator('[data-troop-item]').count(), 0)
  }
  await page.mouse.move(2, 2)
  await page.keyboard.press('Tab')
  await panel.locator('[data-troop-back]').focus()
  assert.equal(
    await page.evaluate(() => calls.some(([command]) => command === 101)),
    false,
  )
}
