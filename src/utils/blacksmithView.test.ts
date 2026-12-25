import { expect, it } from 'vitest'
import { readMessage } from '../i18n/messages'
import { blacksmithView } from './blacksmithView'
import type { BlacksmithState } from '../browser/engine/blacksmith-schema.mjs'
import type { Language } from '../browser/locale-state.mjs'
import type { MessageKey } from '../i18n/messages'
import type { ForgeView } from './blacksmithView.types'

const UPGRADE = { level: 3, remaining: 2, qualified: true }
const FLEET = { stock: 2, owned: 1, cost: 1500, canBuy: true }

function describe(
  forge: BlacksmithState,
  language: Language = 'en',
): ForgeView {
  function translate(messageKey: MessageKey): string {
    return readMessage(messageKey, language)
  }

  return blacksmithView(forge, { language, translate })
}

it('describes a machine sold for the first time', () => {
  const forge = { unit: { name: '{Ballista}' }, cost: 2500, canBuy: true }

  expect(describe(forge)).toEqual({
    machine: 'Ballista',
    notes: ['Equip the visiting hero with a war machine.'],
    statsTitle: 'War machine stats',
    stats: [],
    price: '2,500',
    refusal: '',
    purchase: { label: 'Buy Ballista', disabled: false },
    extraUnit: null,
  })
  expect(describe(forge, 'fr')).toMatchObject({
    price: '2\u202f500',
    purchase: { label: 'Acheter Ballista' },
  })
})

it('names the machine before the engine does', () => {
  expect(describe({})).toMatchObject({
    machine: 'War machine',
    price: '0',
    purchase: { label: 'Buy war machine', disabled: true },
  })
})

it.each<readonly [BlacksmithState, string]>([
  [{}, 'A visiting hero, a free equipment slot and enough gold are required.'],
  [{ alreadyOwned: true }, 'This hero already owns this war machine.'],
  [{ fleet: { ...FLEET, stock: 0 } }, 'The blacksmith is out of stock.'],
  [{ fleet: FLEET }, 'Not enough gold.'],
  [{ upgrade: UPGRADE }, 'Not enough gold.'],
  [{ upgrade: { ...UPGRADE, qualified: false } }, 'Requires a level 3 hero.'],
  [
    { upgrade: { ...UPGRADE, qualified: false, remaining: 0 } },
    'The blacksmith has reached its daily limit.',
  ],
])('explains why nothing can be bought (%#)', (forge, refusal) => {
  expect(describe(forge).refusal).toBe(refusal)
})

it('compares the levels and lists what the forge still has', () => {
  const forge = describe({
    fleet: FLEET,
    upgrade: {
      ...UPGRADE,
      currentStats: { baseHealth: 1250, damagePercent: 110 },
      nextStats: { baseHealth: 1500, damagePercent: 120 },
    },
  })

  expect(forge.notes).toEqual([
    'Current level 2 · Upgrades available today 2',
    'In stock · 2',
    'Owned by the hero · 1',
  ])
  expect(forge.statsTitle).toBe('Current and next levels')
  expect(forge.stats).toEqual([
    { name: 'Base HP', value: '1,250 → 1,500' },
    { name: 'Shot damage', value: '110% → 120%' },
  ])
  expect(forge.extraUnit).toEqual({
    label: 'Buy one unit · 1,500 gold',
    disabled: false,
  })
})

it('shows the current level alone when the next one is unknown', () => {
  const forge = describe({
    upgrade: { ...UPGRADE, currentStats: { manaPerRound: 2 } },
  })

  expect(forge.stats).toEqual([{ name: 'Mana per round', value: '2' }])
  expect(forge.extraUnit).toBeNull()
})
