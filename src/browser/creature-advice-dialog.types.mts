import type { ComparisonRow } from './creature-exchange-report.mjs'
import type { TeamNote } from './creature-team-compatibility.mjs'

export interface AdviceUnit {
  readonly name?: string | null
  readonly count?: unknown
}

export interface CreatureAdvice {
  readonly verdict: string
  readonly headline: string
  readonly action?: string
  readonly why?: string
  readonly targetUnit?: AdviceUnit | null
  readonly comparison?: readonly ComparisonRow[]
  readonly teamNotes?: readonly TeamNote[]
}

export interface AdviceTrigger {
  readonly unit: AdviceUnit
  readonly advice: Pick<CreatureAdvice, 'verdict' | 'headline'>
  readonly attrs?: string
  readonly extraClass?: string
}

export interface AdviceSelection {
  readonly label: string
  readonly onSelect: () => void
}

export interface AdviceDialogOptions {
  readonly container: Element
  readonly unit: AdviceUnit
  readonly advice: CreatureAdvice
  readonly fr: boolean
  readonly select?: AdviceSelection | null
  readonly belowTop?: boolean
}
