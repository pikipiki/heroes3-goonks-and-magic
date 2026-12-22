import { afterAll, afterEach, beforeAll, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { localeSession } from '../../web/locale-state.mjs'
import { firstPanel } from './first-panel.mjs'

const originalDecode = HTMLImageElement.prototype.decode
let createHeroEquipment

beforeAll(async () => {
  HTMLImageElement.prototype.decode = vi.fn().mockResolvedValue()
  createHeroEquipment = (await import('../../web/hero-equipment.mjs'))
    .createHeroEquipment
})
afterAll(() => {
  HTMLImageElement.prototype.decode = originalDecode
})
afterEach(() => {
  vi.restoreAllMocks()
  installScreenComponents().dispose()
  document.body.innerHTML = ''
  localeSession.language = 'en'
})

export function mountEquipment(language, options = {}) {
  localeSession.language = language
  const root = document.createElement('main')
  root.innerHTML = '<div class="mobile-play"></div>'
  document.body.append(root)
  const command = vi.fn()
  const equipment = createHeroEquipment({ root, command, ...options })
  const panel = firstPanel(equipment, root, '.hero-equipment-page', {
    mode: 'hero',
    heroWindow: {},
  })
  const tab = (name) => panel.querySelector(`[data-hero-tab="${name}"]`).click()
  return { root, command, equipment, panel, tab }
}

export const armyState = (slots, hero = {}) => ({
  mode: 'hero',
  turn: true,
  heroWindow: { id: 5, name: 'Orrin', slots: [], backpack: [], ...hero },
  armies: [{ id: 5, name: 'Orrin', slots }],
})
export const pikemen = { id: 1, name: 'Pikeman', count: 10 }
