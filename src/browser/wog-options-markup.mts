import { firstWogRules } from './wog-first-rules.mjs'
import type { WogRule } from './wog-first-rules.mjs'
import { furtherWogRules } from './wog-further-rules.mjs'
import { radioChoicesMarkup, uiText } from './ui/material-components.mjs'

const wogRules: readonly WogRule[] = [...firstWogRules, ...furtherWogRules]
const mapRuleModeIndex = 73
const booleanChoices = [-1, 1, 0]
const mapRuleModeChoices = [-1, 0, 1, 2, 3, 4, 5]

export const wogRuleCount = wogRules.length

export const wogPanelMarkup =
  '<summary>Options WoG</summary><div class="lobby-panel-body"><p class="lobby-help"></p><div class="wog-rules"></div><p class="wog-options-status" role="status"></p></div>'

export function ruleMarkup(index: number) {
  const values =
    index === mapRuleModeIndex ? mapRuleModeChoices : booleanChoices
  const choices = radioChoicesMarkup({
    name: `wog-${index}`,
    labelledBy: `wog-rule-title-${index}`,
    className: 'wog-rule-choices',
    choices: values.map((value) => ({
      value: String(value),
      attributes: `data-wog-option="${index}"`,
    })),
  })

  return `<legend id="wog-rule-title-${index}"></legend><p class="lobby-help"></p>${choices}`
}

const choiceLabels = (index: number) =>
  index === mapRuleModeIndex
    ? uiText(
        [
          'Map',
          'Choose with defaults',
          'Choose without defaults',
          'Selected rules',
          'Two random rules',
          'Two from selection',
          'No rules',
        ],
        [
          'Carte',
          'Choix avec valeurs par défaut',
          'Choix sans valeurs par défaut',
          'Règles sélectionnées',
          'Deux règles au hasard',
          'Deux parmi la sélection',
          'Aucune règle',
        ],
      )
    : uiText(['Map', 'On', 'Off'], ['Carte', 'Oui', 'Non'])

const ruleTexts = (
  [english, french, englishHelp, frenchHelp]: WogRule,
  index: number,
) => ({
  title: uiText(english, french),
  help: uiText(englishHelp, frenchHelp),
  labels: choiceLabels(index),
})

export const firstRuleTexts = (count: number) =>
  wogRules.slice(0, count).map(ruleTexts)

export const introductionText = () =>
  uiText(
    '“Map” keeps the author’s rules. These choices apply only to the new game and are stored in its save.',
    '« Carte » conserve les règles de son auteur. Ces choix concernent uniquement la nouvelle partie et sont enregistrés avec sa sauvegarde.',
  )

export const unconfirmedText = () =>
  uiText(
    'Setting was not confirmed. Please retry.',
    'Réglage non confirmé. Réessaie.',
  )

export const statusText = (pending: boolean) =>
  pending
    ? uiText('Applying setting…', 'Application du réglage…')
    : uiText('Options up to date.', 'Options à jour.')
