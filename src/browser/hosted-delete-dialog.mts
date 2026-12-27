import { elementIn } from './hosted-match-form.mjs'
import { createUIElement } from './ui/material-components.mjs'
import { showHostedDeleteConfirmation } from './ui/mui-runtime.mjs'

import type { DeleteDialog } from './hosted-delete-dialog.types.mjs'
import type { HostTranslate } from './hosted-match-answer.mjs'

export function createDeleteDialog(translate: HostTranslate): DeleteDialog {
  const dialog = createUIElement('dialog')
  dialog.className = 'hosted-delete-dialog'
  dialog.setAttribute('aria-labelledby', 'hosted-delete-title')

  const title = translate('Delete this game?', 'Supprimer cette partie ?')
  const explanation = translate(
    'The save and access for every player will be removed from the server.',
    'La sauvegarde et les accès de tous les joueurs seront supprimés du serveur.',
  )
  const cancelLabel = translate('Cancel', 'Annuler')
  const confirmLabel = translate('Delete', 'Supprimer')
  showHostedDeleteConfirmation(dialog, {
    title,
    explanation,
    cancelLabel,
    confirmLabel,
  })

  const name = elementIn(dialog, '[data-delete-name]')
  const cancel = elementIn<HTMLButtonElement>(dialog, '[data-delete-cancel]')
  const confirm = elementIn<HTMLButtonElement>(dialog, '[data-delete-confirm]')
  cancel.setAttribute('autofocus', '')

  function setBusy(busy: boolean): void {
    confirm.disabled = cancel.disabled = busy
    confirm.textContent = busy
      ? translate('Deleting…', 'Suppression…')
      : confirmLabel

    if (busy) {
      dialog.setAttribute('aria-busy', 'true')
    } else {
      dialog.removeAttribute('aria-busy')
    }
  }

  return { dialog, name, cancel, confirm, setBusy }
}

export type { DeleteDialog } from './hosted-delete-dialog.types.mjs'
