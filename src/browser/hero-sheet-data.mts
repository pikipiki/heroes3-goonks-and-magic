import type { ArtifactSet } from './advanced-classes-details.mjs'
import type { Henchman } from './henchman-sheet.types.mjs'
import { getLanguage } from './locale-state.mjs'
import { required } from './required-value.mjs'
import type { EquipmentData } from './troop-equipment-page.mjs'
import type { CreatureStatsUnit } from './ui/material-components.mjs'
import type { WarMachine } from './war-machine-stats.mjs'

export interface TroopUnit extends CreatureStatsUnit {
  readonly id: number
  readonly name: string
  readonly count: number
  readonly key?: string
  readonly shooter?: boolean
}

export type TroopSlots = readonly (TroopUnit | null | undefined)[]

export interface HeroArmy {
  readonly id: number
  readonly name?: string
  readonly slots?: TroopSlots
}

export interface HeroArtifact {
  readonly slot: number
  readonly name?: string
  readonly description?: string
  readonly icon?: number
  readonly allowed?: boolean
  readonly locked?: boolean
  readonly movable?: boolean
  readonly canAssemble?: boolean
  readonly canDisassemble?: boolean
}

export interface SourceProgression {
  readonly family?: string
  readonly warMachines?: boolean
  readonly attackDefense: number
  readonly damage: number
  readonly healthPercent: number
}

export interface HeroSpecialty {
  readonly name?: string
  readonly icon?: number
  readonly description?: string
  readonly sourceProgression?: SourceProgression
}

export interface HeroSkill {
  readonly name: string
  readonly mastery?: string
  readonly icon?: number
  readonly description?: string
  readonly espionage?: boolean
}

export interface CampaignEffect {
  readonly kind: number
  readonly delta: number
  readonly remainingDays: number
  readonly permanent?: boolean
}

export interface CombatStat {
  readonly icon?: number
  readonly value: number
}

export interface PortraitArea {
  readonly x: number
  readonly y: number
  readonly w: number
  readonly h: number
}

export interface HeroWindow {
  readonly id: number
  readonly slots: readonly HeroArtifact[]
  readonly backpack: readonly HeroArtifact[]
  readonly picked?: { readonly name?: string } | null
  readonly name?: string
  readonly className?: string
  readonly level?: number
  readonly owned?: boolean
  readonly mana?: number
  readonly manaLimit?: number
  readonly manaIcon?: number
  readonly experience?: number
  readonly experienceIcon?: number
  readonly primaryIcons?: readonly number[]
  readonly primarySkills?: readonly number[]
  readonly specialty?: HeroSpecialty | null
  readonly skills?: readonly HeroSkill[]
  readonly campaignEffects?: readonly CampaignEffect[]
  readonly caveEffects?: string
  readonly morale?: CombatStat
  readonly luck?: CombatStat
  readonly warMachines?: readonly WarMachine[]
  readonly artifactSets?: readonly ArtifactSet[]
  readonly henchman?: Henchman
  readonly canRebalanceSourceArtifacts?: boolean
  readonly commanderIcon?: number
  readonly portrait?: PortraitArea | null
}

export type HeroSheet = Partial<HeroWindow>

export interface HeroState {
  readonly mode?: string
  readonly turn?: boolean
  readonly heroWindow?: HeroWindow | null
  readonly armies?: readonly HeroArmy[]
  readonly troopEquipment?: EquipmentData | null
  readonly troopDeployment?: unknown
}

export interface HeroSession {
  state: HeroState
  tab: string
  selected: number | null
  armySlot: number | null
  splitActive: boolean
  splitAmount: number
  destination: number | null
  confirming: boolean
  henchmanPending: {
    readonly hero: number
    readonly revision: number
  } | null
}

export const armySlotNumbers = [0, 1, 2, 3, 4, 5, 6]

export const isFrench = (): boolean => getLanguage() === 'fr'

export const translated = (english: string, french: string): string =>
  isFrench() ? french : english

export const createHeroSession = (): HeroSession => ({
  state: {},
  tab: 'worn',
  selected: null,
  armySlot: null,
  splitActive: false,
  splitAmount: 1,
  destination: null,
  confirming: false,
  henchmanPending: null,
})

export function clearSelection(session: HeroSession) {
  session.selected = null
  session.armySlot = null
  session.splitActive = false
}

export const heroOf = ({ state }: HeroSession): HeroSheet =>
  state.heroWindow || {}

export const heroIdOf = ({ state }: HeroSession): number =>
  required(state.heroWindow, 'hero window').id

export const isOwned = ({ owned }: HeroSheet): boolean => owned !== false

export function heroArmyOf({ state }: HeroSession): HeroArmy | undefined {
  const { id: heroId, name } = state.heroWindow || {}
  const armies = state.armies || []
  if (Number.isInteger(heroId)) return armies.find((army) => army.id === heroId)

  return armies.find((army) => army.name === name) || armies[0]
}

export function selectedTroop({ armySlot }: HeroSession, army?: HeroArmy) {
  return armySlot === null ? null : (army?.slots?.[armySlot] ?? null)
}

export function listedArtifacts({
  state,
  tab,
}: HeroSession): readonly HeroArtifact[] {
  if (tab === 'worn') return state.heroWindow?.slots || []

  return (tab === 'backpack' && state.heroWindow?.backpack) || []
}

export const canPlaceArtifact = ({ state }: HeroSession): boolean =>
  !!state.turn &&
  state.heroWindow?.owned !== false &&
  !!state.heroWindow?.picked

export const destinationOf = (session: HeroSession) =>
  canPlaceArtifact(session)
    ? listedArtifacts(session).find(
        ({ allowed, slot }) => slot === session.destination && allowed,
      )
    : undefined
