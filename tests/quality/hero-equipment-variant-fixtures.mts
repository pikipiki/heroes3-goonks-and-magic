import { afterAll, afterEach, beforeAll, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { localeSession } from '../../web/locale-state.mjs'
import { firstPanel } from './first-panel.mts'

import { required } from '../../src/browser/required-value.mts'

import type { Language } from '../../src/browser/locale-state.mts'
import type { createHeroEquipment as createEquipment } from '../../src/browser/hero-equipment.mts'
import type {
  TroopSlots,
  TroopUnit,
} from '../../src/browser/hero-sheet-data.mts'
import type {
  EquipmentOptions,
  MountedEquipmentFixture,
  VariantArmyState,
  VariantEquipment,
  VariantHeroWindow,
} from './hero-equipment-variant-fixtures.types.mts'

const originalDecode = HTMLImageElement.prototype.decode
let createHeroEquipment: typeof createEquipment

beforeAll(async () => {
  HTMLImageElement.prototype.decode = vi
    .fn<() => Promise<void>>()
    .mockResolvedValue()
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

export function mountEquipment(
  language: Language,
  options: EquipmentOptions = {},
): MountedEquipmentFixture {
  localeSession.language = language
  const root = document.createElement('main')
  root.innerHTML = '<div class="mobile-play"></div>'
  document.body.append(root)
  const command = vi.fn()
  const equipment: VariantEquipment = createHeroEquipment({
    root,
    command,
    ...options,
  })
  const panel = firstPanel(equipment, root, '.hero-equipment-page', {
    mode: 'hero',
    heroWindow: {},
  })
  const tab = (name: string): void =>
    required(
      panel.querySelector<HTMLElement>(`[data-hero-tab="${name}"]`),
      'hero equipment tab',
    ).click()
  return { root, command, equipment, panel, tab }
}

export const armyState = <Hero extends VariantHeroWindow>(
  slots: TroopSlots,
  hero: Partial<Hero> = {},
): VariantArmyState<Hero> => ({
  mode: 'hero',
  turn: true,
  heroWindow: { id: 5, name: 'Orrin', slots: [], backpack: [], ...hero },
  armies: [{ id: 5, name: 'Orrin', slots }],
})
export const pikemen: TroopUnit = { id: 1, name: 'Pikeman', count: 10 }
