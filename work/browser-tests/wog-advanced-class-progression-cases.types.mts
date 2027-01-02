import type { PublishedMap } from './native-published-state.types.mts'
import type { CareerScenario } from './wog-final-advanced-cases.types.mts'

interface ClassSkill {
  name: string
  mastery: string
}

export interface ClassHero {
  level: number
  className: string
  skills: readonly ClassSkill[]
}

export interface ClassDialog {
  title?: string
  queryId?: number
  lines?: readonly string[]
  choices?: readonly { selectable: boolean; label: string }[]
}

export interface ClassFrame extends PublishedMap {
  mode: string
  turn?: boolean
  hasPath?: boolean
  canAutoCombat?: boolean
  dialogKind?: string
  dialogPresentation: ClassDialog
  heroWindow: ClassHero
}

interface Tile {
  tileX: number
  tileY: number
}

export type MasteryProfile = [string, RegExp, string[]]

interface ProgressionTrial {
  enabled: number
  before: number
  after: number
  mastered: ClassSkill[]
  notices: string[]
}

interface MasteryReport {
  profile: string
  skills: ClassSkill[]
  notices: string[]
  nobles: ClassDialog | null
}

type ClassReport =
  MasteryReport | { advancedClassProgression: ProgressionTrial[] }

export interface ClassScenario extends Pick<
  CareerScenario,
  'page' | 'boot' | 'command' | 'save' | 'approachEnemy'
> {
  report: { scenarios: ClassReport[] }
  state(): Promise<ClassFrame>
  wait(
    predicate: () => unknown,
    previous?: undefined,
    limit?: number,
  ): Promise<unknown>
  wait(
    predicate: (previous: string) => unknown,
    previous: string,
  ): Promise<unknown>
  wait(
    predicate: (previous: Tile) => unknown,
    previous: Tile,
    limit: number,
  ): Promise<unknown>
}
