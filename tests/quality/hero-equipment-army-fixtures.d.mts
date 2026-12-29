import type { Mock } from 'vitest'
import type { createHeroEquipment } from '../../src/browser/hero-equipment.mts'

interface ArmyEquipmentFixture {
  panel: Element | null
  equipment: ReturnType<typeof createHeroEquipment>
  command: Mock<(...args: unknown[]) => unknown>
  notify: Mock<(...args: unknown[]) => unknown>
  onManage: Mock<(...args: unknown[]) => unknown>
  onUpgradeAll: Mock<(...args: unknown[]) => unknown>
}

export function setupArmyEquipment(language?: string): ArmyEquipmentFixture

export function splitToggle(): HTMLElement

export function quantity(): HTMLElement

export function armySlots(): HTMLElement[]

export function pasteQuantity(amount: string): Promise<void>
