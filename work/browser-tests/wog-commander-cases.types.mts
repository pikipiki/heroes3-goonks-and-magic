import type { AdventureResources } from './wog-adventure.types.mts'
import type { Page } from 'playwright-core'
import type { TrainingProgram } from './wog-spell-cases.types.mts'

interface CommanderTree {
  readonly abilities: readonly { id: number; learned: boolean }[]
  readonly skills: readonly { id: number; rank: number }[]
}

interface CommanderDialog {
  readonly lines: readonly string[]
  readonly commanderTree: CommanderTree
}

interface HutObservation {
  enabled: boolean
  accepted: boolean
  learnedMaximumDamage: boolean
  increasedCommanderAttack: boolean
  heroLearnedHutSkill: boolean
}

export interface CommanderHutScenario {
  boot(options: {
    enabled: boolean
    adventureFixture: string
    adventureChoices: readonly (readonly [number, number])[]
    artifactLanguage: string
  }): Promise<unknown>
  sheet(): Promise<{ skills: readonly { name: string }[] }>
  state(): Promise<{ mode: string; dialogPresentation: CommanderDialog }>
  command(code: number): Promise<unknown>
  wait(predicate: () => unknown): Promise<unknown>
  wait(
    predicate: (original: string) => boolean,
    original: string,
  ): Promise<unknown>
  approachEnemy(distance: number): Promise<void>
  page(): Page
  report: { scenarios: HutObservation[] }
}

interface CommanderSkillTree {
  readonly selectedSkill?: number
  readonly level: number
  readonly maxRank: number
  readonly skills: readonly { selectable: boolean; id: number; rank: number }[]
  readonly abilities: readonly {
    selectable: boolean
    id: number
    learned: boolean
  }[]
}

export interface SkillFrame {
  readonly dialogPresentation?: {
    readonly queryId: number
    readonly lines?: readonly string[]
    readonly commanderTree?: CommanderSkillTree
  }
  readonly mode: string
  readonly turn?: boolean
}

interface CommandControls {
  command(code: number, ...values: number[]): Promise<unknown>
  wait(predicate: () => unknown): Promise<unknown>
  wait<Value>(
    predicate: (value: Value) => unknown,
    value: Value,
  ): Promise<unknown>
  page(): Page
}

export interface SkillScenario extends CommandControls {
  boot(options: {
    enabled: boolean
    adventureChoices: readonly (readonly [number, number])[]
    scriptTown: boolean
    scriptProgram: TrainingProgram
    commanderWordFixture: { hero: string }
    levelArtifactChoice: number
    expectedDialog: string
  }): Promise<unknown>
  state(): Promise<SkillFrame>
  report: { scenarios: { baseSkills: number; specialAbilities: number }[] }
}

interface CommanderSetup {
  enabled: boolean
  adventureFixture: string
  adventureChoices: readonly (readonly [number, number])[]
  artifactLanguage: string
  enemyCount?: number
}

interface CommanderStack {
  readonly stackId: number
  readonly key: string
  readonly remainingCasts: number
  readonly spellEffects?: readonly { name: string }[]
  readonly occupied: readonly number[]
}

export interface EnhancedFrame {
  readonly mode: string
  readonly activeUnit: { name: string; commander: boolean }
  readonly activeStack: number
  readonly round: number
  readonly canAct?: boolean
  readonly canRetreat?: boolean
  readonly selectedSpell: string
  readonly battleUnits: readonly CommanderStack[]
  readonly dialogPresentation: CommanderDialog & {
    unit: { name: string; health: number; speed: number; damageMax: number }
  }
}

interface CommanderLesson {
  enabled: boolean
  stats: { health: number; speed: number; damage: number }
  learnedAbilities: number[]
}

export interface EnhancedSpell extends CommandControls {
  boot(options: CommanderSetup): Promise<unknown>
  state(): Promise<EnhancedFrame>
  approachEnemy(distance?: number): Promise<void>
  report: {
    scenarios: (
      CommanderLesson | { appliedSpells: string[]; chargesUsed: number }
    )[]
  }
}

export interface EnhancedScenario extends EnhancedSpell {
  sheet(): Promise<unknown>
}

export interface SanctuaryFrame {
  readonly resources: AdventureResources
  readonly canUseMagic?: boolean
  readonly dialogKind?: string
  readonly turn?: boolean
  readonly hasPath?: boolean
  readonly heroMoving?: boolean
  readonly mode: string
  readonly spellTargeting?: boolean
  readonly battleUnits: readonly { armySlot: number; enemy: boolean }[]
  readonly battleCells: readonly { spellTarget: boolean; hex: number }[]
  readonly battleResult: { won: boolean }
  readonly dialogPresentation: { lines: readonly string[] }
}

export interface SanctuaryTravel {
  approachEnemy(): Promise<void>
  wait(predicate: () => unknown): Promise<unknown>
  command(code: number, ...values: number[]): Promise<unknown>
  state(): Promise<SanctuaryFrame>
}

export interface SanctuaryScenario extends SanctuaryTravel {
  boot(options: CommanderSetup): Promise<unknown>
  page(): Page
  report: {
    scenarios: { donation: number; commanderReturnedToCombat: boolean }[]
  }
}

export interface RecruitmentFrame {
  readonly mode: string
  readonly resources: readonly number[]
  readonly townCommanderRecruitment?: unknown
  readonly dialogPresentation: CommanderDialog & {
    unit: { name: string }
    choices: readonly { label: string }[]
  }
}

interface RecruitmentReport {
  enabled: true
  cancelKeptGold: boolean
  cost: number
  commander: string
  language: string
}

export interface RecruitmentScenario {
  boot(options: {
    enabled: boolean
    inTown: boolean
    adventureChoices: readonly (readonly [number, number])[]
    artifactLanguage: string
  }): Promise<unknown>
  sheet(): Promise<unknown>
  state(): Promise<RecruitmentFrame>
  command(code: number, ...values: number[]): Promise<unknown>
  wait(predicate: () => unknown): Promise<unknown>
  wait<Value>(
    predicate: (value: Value) => unknown,
    value: Value,
  ): Promise<unknown>
  page(): Page
  report: {
    scenarios: (
      RecruitmentReport | { enabled: false; recruitmentOffered: false }
    )[]
  }
}

export interface ArtifactHero {
  readonly skills: readonly { name: string; mastery: string }[]
  readonly primarySkills: readonly [number, ...number[]]
  readonly backpack: readonly {
    name: string
    slot: number
    description: string
  }[]
  readonly slots: readonly { name?: string; slot: number; allowed: boolean }[]
  readonly picked?: { name: string }
}

export interface ArtifactFrame {
  heroWindow: ArtifactHero
}

export interface ArtifactSelection extends Pick<
  CommandControls,
  'command' | 'wait'
> {
  slot: number
}

interface EquippedArtifact {
  enabled: true
  extraAttack: number
  skill: string
  permanent: boolean
}

export interface ArtifactScenario extends CommandControls {
  boot(options: CommanderSetup): Promise<unknown>
  sheet(): Promise<ArtifactHero>
  state(): Promise<ArtifactFrame>
  report: {
    scenarios: (EquippedArtifact | { enabled: false; heroCanEquip: false })[]
  }
}
