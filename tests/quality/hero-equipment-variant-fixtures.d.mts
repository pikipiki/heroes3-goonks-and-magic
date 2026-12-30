import type { Mock } from 'vitest'

import type { createHeroEquipment } from '../../src/browser/hero-equipment.mts'
import type {
  CombatStat,
  HeroSkill,
  HeroState,
  TroopSlots,
  TroopUnit,
} from '../../src/browser/hero-sheet-data.mts'
import type {
  FixtureEquipment,
  FixtureHeroWindow,
} from './hero-equipment-army-fixtures.mjs'

type EquipmentOptions = Omit<
  Parameters<typeof createHeroEquipment>[0],
  'root' | 'command'
>

type VariantHeroWindow = Omit<FixtureHeroWindow, 'luck' | 'skills'> & {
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

type VariantEquipment = Omit<FixtureEquipment, 'update'> & {
  update(snapshot: VariantSnapshot): void
}

interface MountedEquipmentFixture {
  root: HTMLElement
  command: Mock<(...args: unknown[]) => unknown>
  equipment: VariantEquipment
  panel: HTMLElement
  tab(name: string): void
}

interface DefaultHero {
  id: number
  name: string
  slots?: []
  backpack: []
}

interface VariantArmy {
  id: number
  name: string
  slots: TroopSlots
}

interface VariantArmyState<Hero> {
  mode: 'hero'
  turn: boolean
  heroWindow: Omit<DefaultHero, keyof Hero> & Hero
  armies: [VariantArmy]
}

export function mountEquipment(
  language: string,
  options?: EquipmentOptions,
): MountedEquipmentFixture

export function armyState(slots: TroopSlots): VariantArmyState<DefaultHero>

export function armyState<Hero extends VariantHeroWindow>(
  slots: TroopSlots,
  hero: Hero,
): VariantArmyState<Hero>

export const pikemen: TroopUnit
