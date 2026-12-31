import type { Mock } from 'vitest'

import type { createHeroEquipment } from '../../src/browser/hero-equipment.mts'
import type {
  CombatStat,
  HeroSkill,
  HeroState,
  TroopSlots,
} from '../../src/browser/hero-sheet-data.mts'
import type {
  FixtureEquipment,
  FixtureHeroWindow,
} from './hero-equipment-army-fixtures.types.mts'

export type EquipmentOptions = Omit<
  Parameters<typeof createHeroEquipment>[0],
  'root' | 'command'
>

export type VariantHeroWindow = Omit<FixtureHeroWindow, 'luck' | 'skills'> & {
  readonly luck?: Omit<CombatStat, 'value'> & {
    readonly value: number | string
  }
  readonly skills?: readonly (Omit<HeroSkill, 'name'> & {
    readonly name?: string
  })[]
}

type VariantSnapshot = Omit<HeroState, 'heroWindow'> & {
  readonly heroWindow?: VariantHeroWindow | null
}

export type VariantEquipment = Omit<FixtureEquipment, 'update'> & {
  update(snapshot: VariantSnapshot): void
}

export interface MountedEquipmentFixture {
  root: HTMLElement
  command: Mock<(...args: unknown[]) => unknown>
  equipment: VariantEquipment
  panel: HTMLElement
  tab(name: string): void
}

interface DefaultHero {
  id: number
  name: string
  slots?: NonNullable<FixtureHeroWindow['slots']>
  backpack: NonNullable<FixtureHeroWindow['backpack']>
}

interface VariantArmy {
  id: number
  name: string
  slots: TroopSlots
}

export interface VariantArmyState<Hero> {
  mode: 'hero'
  turn: boolean
  heroWindow: DefaultHero & Partial<Hero>
  armies: [VariantArmy]
}
