import '@testing-library/jest-dom/vitest'
import { screen, userEvent } from 'storybook/test'
import { afterAll, afterEach, beforeAll, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { localeSession } from '../../web/locale-state.mjs'
import { firstPanel } from './first-panel.mjs'

const originalDecode = HTMLImageElement.prototype.decode
let createHeroEquipment

beforeAll(async () => {
  HTMLImageElement.prototype.decode = vi.fn().mockResolvedValue()
  const mod = await import('../../web/hero-equipment.mjs')
  createHeroEquipment = mod.createHeroEquipment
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

export function setupArmyEquipment(language = 'fr') {
  localeSession.language = language
  const root = document.createElement('main')
  root.innerHTML = '<div class="mobile-play"></div>'
  document.body.append(root)
  const command = vi.fn()
  const notify = vi.fn()
  const onManage = vi.fn()
  const onUpgradeAll = vi.fn()
  const equipment = createHeroEquipment({
    root,
    command,
    notify,
    onManage,
    onUpgradeAll,
    portrait: () => '<span class="art"></span>',
  })
  const panel = firstPanel(equipment, root, '.hero-equipment-page', {
    mode: 'hero',
    heroWindow: {},
  })
  return { panel, equipment, command, notify, onManage, onUpgradeAll }
}

export const splitToggle = () =>
  screen.getByRole('checkbox', { name: /Split|Scinder/u })
export const quantity = () => screen.getByRole('spinbutton')
export const armySlots = () =>
  screen.getAllByRole('button', { name: / × |Empty slot|Emplacement libre/u })

export async function pasteQuantity(amount) {
  await userEvent.clear(quantity())
  await userEvent.click(quantity())
  await userEvent.paste(amount)
}
