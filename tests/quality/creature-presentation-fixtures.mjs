import { afterAll, beforeAll, vi } from 'vitest'
import { firstPanel } from './first-panel.mjs'

export function useStyleIterator() {
  const original = CSSStyleDeclaration.prototype[Symbol.iterator]
  beforeAll(() => {
    CSSStyleDeclaration.prototype[Symbol.iterator] ??= function* styles() {
      for (let index = 0; index < this.length; index++) yield this[index]
    }
  })
  afterAll(() => {
    CSSStyleDeclaration.prototype[Symbol.iterator] = original
  })
}

export function canvasContext() {
  const context = { drawImage: vi.fn(), clearRect: vi.fn(), fillRect: vi.fn() }
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context)
  return context
}

export function hallDouble() {
  return {
    update: vi.fn(),
    panel: document.createElement('section'),
    focusUnit: vi.fn(),
    paint: vi.fn(() => false),
  }
}

export function mountPresentation(createCreaturePresentation, reduced = false) {
  vi.stubGlobal('matchMedia', () => ({
    matches: reduced,
    addEventListener: () => {},
    removeEventListener: () => {},
  }))
  const root = document.createElement('div')
  root.innerHTML =
    '<div class="mobile-play"><div class="mobile-recruit-amount"><input id="recruit-number"></div></div><nav class="mobile-nav"><button>Recruit</button></nav>'
  document.body.append(root)
  const command = vi.fn()
  const pointer = vi.fn()
  const presentation = createCreaturePresentation({
    root,
    command,
    pointer,
    buildingArt: vi.fn(),
    openBuildings: vi.fn(),
  })
  const panel = firstPanel(presentation, root, '.creature-presentation', {
    mode: 'creature',
  })
  const click = (selector) => panel.querySelector(selector).click()
  return { root, command, pointer, presentation, panel, click }
}

export const pikeman = {
  id: 1,
  name: 'Pikeman <A>',
  count: 12,
  attack: 4,
  defense: 5,
  damageMin: 1,
  damageMax: 3,
  health: 10,
  speed: 4,
  cost: [0, 0, 0, 0, 0, 0, 60],
}

export const halberdier = {
  ...pikeman,
  id: 2,
  name: 'Halberdier',
  upgradeRank: 2,
}

export const angelArmy = {
  slots: [
    {
      id: 5,
      name: 'Angel',
      count: 1,
      attack: 20,
      defense: 20,
      damageMin: 50,
      damageMax: 50,
      health: 200,
      speed: 12,
    },
  ],
}
