import {
  isCommander,
  isHenchman,
  isSummary,
  localized,
} from './dialog-state.mjs'
import type { DialogData, NativeDialogState } from './dialog-state.mjs'
import { plainGameText } from './game-text.mjs'
import { required } from './required-value.mjs'

const headingPattern = /^\{([^{}]+)\}\s*\n/

export const gameText = (value: unknown) => plainGameText(value || '')

function headingOf({ title, lines = [] }: DialogData) {
  if (title !== 'Game message') return undefined

  for (const line of lines) {
    const heading = headingPattern.exec(String(line))
    if (heading) return heading[1]
  }

  return undefined
}

export function dialogTitle(state: NativeDialogState, data: DialogData) {
  if (isCommander(state))
    return state.dialogKind === 'commander'
      ? localized('Commander', 'Commandant')
      : localized('Commander level up', 'Progression du commandant')

  if (isSummary(data)) return localized('Artifacts received', 'Artefacts reçus')

  if (isHenchman(state)) return localized('Henchman', 'Compagnon')

  return headingOf(data) || data.title
}

export function dialogLines(
  { dialogKind }: NativeDialogState,
  data: DialogData,
): string[] {
  if (dialogKind === 'commander') return []

  if (dialogKind === 'commander-level-up')
    return [
      localized(
        'Choose a skill to upgrade.',
        'Choisis une compétence à améliorer.',
      ),
    ]

  const withHeading = headingOf(data) !== undefined
  const lines = (data.lines || []).map((line) =>
    gameText(withHeading ? String(line).replace(headingPattern, '') : line),
  )

  return [...new Set(lines.filter((line) => line && line !== 'or'))]
}

function campaignConfirm({ scriptDialog, cancel }: DialogData) {
  if (scriptDialog) return localized('✓ Confirm', '✓ Valider')

  return cancel
    ? localized('✓ Yes', '✓ Oui')
    : localized('✓ Continue', '✓ Continuer')
}

export function confirmLabel(
  { dialogKind, highScore }: NativeDialogState,
  data: DialogData,
  showTree: boolean,
): string {
  switch (String(dialogKind)) {
    case 'high-score':
      return required(highScore, 'high score').won
        ? localized('✓ Save score', '✓ Enregistrer le score')
        : localized('✓ Continue', '✓ Continuer')
    case 'source-campaign':
      return campaignConfirm(data)
    case 'commander':
      return '← Back'
    case 'commander-level-up': {
      const chosen = data.choices?.find(({ selected }) => selected)

      return showTree && chosen
        ? `✓ ${gameText(chosen.label)}`
        : localized('Confirm skill', 'Valider la compétence')
    }
    case 'shipyard':
      return localized('Build boat', 'Construire le bateau')
    case 'henchman-offer':
      return localized('Choose a henchman', 'Choisir un compagnon')
    case 'henchman-resurrection':
      return localized('Resurrect henchman', 'Ressusciter le compagnon')
    case 'henchman-choice':
      return localized('Choose this creature', 'Choisir cette créature')
    default:
      return '✓ Confirm'
  }
}

export function cancelLabel(
  { dialogKind }: NativeDialogState,
  { scriptDialog }: DialogData,
): string {
  switch (String(dialogKind)) {
    case 'high-score':
      return localized('Continue without saving', 'Continuer sans enregistrer')
    case 'source-campaign':
      return scriptDialog
        ? localized('← Cancel', '← Annuler')
        : localized('← No', '← Non')
    case 'henchman-offer':
      return localized('Fight without a henchman', 'Combattre sans compagnon')
    case 'henchman-resurrection':
      return localized('Enter without resurrecting', 'Entrer sans ressusciter')
    case 'henchman-choice':
      return localized('Skip this choice', 'Passer ce choix')
    default:
      return '← Back'
  }
}
