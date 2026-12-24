import { highScorePresentation } from './high-score-presentation.mjs'
import { getLanguage } from './locale-state.mjs'
import { required } from './required-value.mjs'
const isOneOf =
  (...kinds) =>
  (state) =>
    state?.dialogKind !== undefined && kinds.includes(state.dialogKind)
export const isCommander = isOneOf('commander', 'commander-level-up')
export const isHenchman = isOneOf(
  'henchman-offer',
  'henchman-choice',
  'henchman-resurrection',
)
export const isCampaign = isOneOf('source-campaign', 'high-score')
export const localized = (english, french) =>
  getLanguage() === 'fr' ? french : english
export function dialogDataOf(state) {
  if (state.mode !== 'dialog') return undefined
  return state.dialogKind === 'high-score'
    ? highScorePresentation(
        required(state.highScore, 'high score'),
        getLanguage(),
      )
    : state.dialogPresentation
}
export const showsQuery = ({ mode, dialogPresentation }, queryId) =>
  mode === 'dialog' && dialogPresentation?.queryId === queryId
export const isSummary = ({ artifactGrantPhase }) =>
  artifactGrantPhase === 'summary'
