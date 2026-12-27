import type { CommanderFactRowProps } from '../../components/hero/CommanderFactRow/CommanderFactRow.types'
import type { CommanderSummarySpeedProps } from '../../components/hero/CommanderSummarySpeed/CommanderSummarySpeed.types'

export interface CommanderSummaryFact extends CommanderFactRowProps {
  readonly field: string
}

export interface CommanderSummaryName extends CommanderSummarySpeedProps {
  readonly name: string
}
