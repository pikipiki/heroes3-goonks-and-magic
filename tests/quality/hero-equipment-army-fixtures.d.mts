import type { Mock } from 'vitest'
import type { createHeroEquipment } from '../../src/browser/hero-equipment.mts'
import type {
  HeroState,
  HeroWindow,
} from '../../src/browser/hero-sheet-data.mts'

type FixtureHeroWindow = Omit<HeroWindow, 'backpack' | 'picked' | 'slots'> &
  Partial<Pick<HeroWindow, 'backpack' | 'slots'>> & {
    readonly picked?: { readonly id?: number; readonly name?: string } | null
  }

type EquipmentSnapshot = Omit<HeroState, 'heroWindow'> & {
  readonly heroWindow?: FixtureHeroWindow | null
}

type FixtureEquipment = Omit<
  ReturnType<typeof createHeroEquipment>,
  'update'
> & {
  update(snapshot: EquipmentSnapshot): void
}

interface ArmyEquipmentFixture {
  panel: Element | null
  equipment: FixtureEquipment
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
