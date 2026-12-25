import type {
  BookSpell,
  SpellbookState,
} from '../../src/browser/engine/spellbook-schema.mts'
import type { SpellbookFrame } from '../../src/browser/spellbook-session.types.mjs'

export const HERO_ID = 7

export const ARROW: BookSpell = {
  id: 15,
  name: 'Magic <Arrow>',
  cost: 5,
  level: 1,
  target: 'enemy',
  description: 'Deals {damage}.',
  enabled: true,
  x: 10,
  y: 20,
}

export const BLESS: BookSpell = {
  id: 30,
  name: 'Bless',
  cost: 50,
  level: 1,
  target: 'ally',
  description: 'Helps',
  enabled: false,
}

export const ARMAGEDDON: BookSpell = {
  id: 41,
  name: 'Armageddon',
  cost: 4,
  level: 4,
  target: 'none',
  description: 'Burns all',
  enabled: false,
}

export function bookOf(extra: Partial<SpellbookState> = {}): SpellbookState {
  return {
    readOnly: false,
    pages: 1,
    page: 0,
    school: -1,
    mana: 20,
    manaLimit: 40,
    inCombat: true,
    combatSpells: true,
    scrollable: true,
    spells: [ARROW, BLESS, ARMAGEDDON],
    ...extra,
  }
}

export function frameOf(
  extra: Partial<SpellbookState> = {},
  heroId: number | null = HERO_ID,
): SpellbookFrame {
  return { mode: 'spellbook', heroId, spellbook: bookOf(extra) }
}
