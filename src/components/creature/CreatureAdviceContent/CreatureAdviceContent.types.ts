import type {
  AdviceUnit,
  CreatureAdvice,
} from '../../../browser/creature-advice-dialog.types.mjs'
import type { TeamNote } from '../../../browser/creature-team-compatibility.mjs'
import type { Language } from '../../../browser/locale-state.mjs'

export interface CreatureAdviceContentProps {
  readonly unit: AdviceUnit
  readonly advice: CreatureAdvice
  readonly language: Language
  readonly selectionLabel?: string | undefined
  readonly onClose?: (() => void) | undefined
  readonly onSelect?: (() => void) | undefined
}

export interface AdviceNotesProps {
  readonly notes: readonly TeamNote[]
  readonly language: Language
}
