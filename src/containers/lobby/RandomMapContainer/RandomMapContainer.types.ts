import type { MessageKey } from '../../../i18n/messages'
import type { RandomMapDraft } from '../../../browser/random-map-draft.types.mjs'

export interface RandomMapContainerProps {
  readonly generating: boolean
  readonly disabled: boolean
  readonly onGenerate: (draft: RandomMapDraft) => void
}

export interface SizeChoice {
  readonly size: number
  readonly name: MessageKey
}
