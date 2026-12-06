import { vi } from 'vitest'

export const spells = [
  {
    id: 15,
    name: 'Magic <Arrow>',
    cost: 5,
    level: 1,
    target: 'enemy',
    description: 'Deals {damage}.',
    enabled: true,
    x: 10,
    y: 20,
  },
  {
    id: 30,
    name: 'Bless',
    cost: 50,
    level: 1,
    target: 'ally',
    description: 'Helps',
    enabled: false,
  },
  {
    id: 41,
    name: 'Armageddon',
    cost: 4,
    level: 4,
    target: 'none',
    description: 'Burns all',
    enabled: false,
  },
]

export function mountSpellbook(createMobileSpellbook) {
  const root = document.createElement('div')
  root.innerHTML = '<div class="mobile-play"></div>'
  document.body.append(root)
  const command = vi.fn()
  const spellbook = createMobileSpellbook({ root, command })
  const panel = () => root.querySelector('.mobile-spellbook')
  const click = (selector) => panel().querySelector(selector).click()
  return {
    root,
    command,
    spellbook,
    get panel() {
      return panel()
    },
    click,
  }
}

export function bookState(extra = {}, book = {}) {
  return {
    mode: 'spellbook',
    heroId: 7,
    spellbook: {
      mana: 20,
      school: -1,
      page: 0,
      pages: 1,
      inCombat: true,
      spells,
      ...book,
    },
    ...extra,
  }
}
