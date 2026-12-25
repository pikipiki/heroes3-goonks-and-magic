import type { CampaignDialogModel } from './campaign-dialog-form.mjs'
import type { CommanderTree } from './commander-tree.mjs'
import type { HighScore } from './high-score-presentation.mjs'
import { highScorePresentation } from './high-score-presentation.mjs'
import { getLanguage } from './locale-state.mjs'
import type { DialogPresentation } from './progression-choices.mjs'
import { required } from './required-value.mjs'
import type { CommanderChoice } from './ui/commander-skill.mjs'
import type { CreatureStatsUnit } from './ui/data-display.mjs'

export interface DialogRect {
  readonly x: number
  readonly y: number
  readonly w: number
  readonly h: number
}

export interface DialogChoice extends CommanderChoice {
  readonly description?: string
  readonly selected?: boolean
  readonly rect?: DialogRect
}

export interface DialogUnit extends CreatureStatsUnit {
  readonly name: string
}

export interface ScriptDialog extends CampaignDialogModel {
  readonly canCancel?: boolean
}

export interface DialogData {
  readonly title?: string
  readonly queryId?: number | undefined
  readonly lines?: readonly unknown[]
  readonly choices?: readonly DialogChoice[]
  readonly cancel?: boolean
  readonly confirmDisabled?: boolean
  readonly visitedObject?: string
  readonly unit?: DialogUnit
  readonly commanderTree?: CommanderTree
  readonly scriptDialog?: ScriptDialog
  readonly artifactGrantPhase?: string
}

export interface NativeDialogState {
  readonly mode?: string
  readonly dialogKind?: string
  readonly windowToken?: number
  readonly campaignPending?: boolean
  readonly rect?: DialogRect
  readonly highScore?: HighScore
  readonly previewUnits?: readonly { readonly previewKey: string }[]
  readonly dialogPresentation?: DialogData & DialogPresentation
}

const isOneOf =
  (...kinds: readonly string[]) =>
  (state: NativeDialogState | undefined) =>
    state?.dialogKind !== undefined && kinds.includes(state.dialogKind)

export const isCommander = isOneOf('commander', 'commander-level-up')
export const isHenchman = isOneOf(
  'henchman-offer',
  'henchman-choice',
  'henchman-resurrection',
)
export const isCampaign = isOneOf('source-campaign', 'high-score')

export const localized = (english: string, french: string) =>
  getLanguage() === 'fr' ? french : english

export function dialogDataOf(state: NativeDialogState): DialogData | undefined {
  if (state.mode !== 'dialog') return undefined

  return state.dialogKind === 'high-score'
    ? highScorePresentation(
        required(state.highScore, 'high score'),
        getLanguage(),
      )
    : state.dialogPresentation
}

export const showsQuery = (
  { mode, dialogPresentation }: NativeDialogState,
  queryId: number | undefined,
) => mode === 'dialog' && dialogPresentation?.queryId === queryId

export const isSummary = ({ artifactGrantPhase }: DialogData) =>
  artifactGrantPhase === 'summary'
