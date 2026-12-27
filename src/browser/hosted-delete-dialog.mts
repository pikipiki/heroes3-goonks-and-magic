import { elementIn } from './hosted-match-form.mjs'
import { useScreenComponents } from './ui/material-components.mjs'
import { showHostedDeleteConfirmation } from './ui/mui-runtime.mjs'
import { renderExistingChildren } from './ui/render.mjs'

import type { DeleteDialog } from './hosted-delete-dialog.types.mjs'
import type { HostTranslate } from './hosted-match-answer.mjs'

function mountDeleteActions(dialog: HTMLDialogElement): void {
  const actions = document.createElement('div')
  actions.className = 'hosted-match-actions'

  const cancel = document.createElement('button')
  cancel.type = 'button'
  cancel.setAttribute('data-native-click', '')
  cancel.setAttribute('data-delete-cancel', '')
  cancel.setAttribute('autofocus', '')

  const confirm = document.createElement('button')
  confirm.type = 'button'
  confirm.className = 'hosted-delete'
  confirm.setAttribute('data-native-click', '')
  confirm.setAttribute('data-delete-confirm', '')

  actions.append(cancel, confirm)
  elementIn(dialog, '.hosted-delete-body').append(actions)
  renderExistingChildren(actions)
}

export function createDeleteDialog(
  translate: HostTranslate,
  parent: Element,
): DeleteDialog {
  const dialog = document.createElement('dialog')
  dialog.className = 'hosted-delete-dialog'
  dialog.setAttribute('aria-labelledby', 'hosted-delete-title')

  const title = translate('Delete this game?', 'Supprimer cette partie ?')
  const explanation = translate(
    'The save and access for every player will be removed from the server.',
    'La sauvegarde et les accès de tous les joueurs seront supprimés du serveur.',
  )
  const cancelLabel = translate('Cancel', 'Annuler')
  const confirmLabel = translate('Delete', 'Supprimer')
  showHostedDeleteConfirmation(dialog, { title, explanation })
  mountDeleteActions(dialog)

  const name = elementIn(dialog, '[data-delete-name]')
  const cancel = elementIn<HTMLButtonElement>(dialog, '[data-delete-cancel]')
  const confirm = elementIn<HTMLButtonElement>(dialog, '[data-delete-confirm]')
  cancel.textContent = cancelLabel
  confirm.textContent = confirmLabel
  parent.append(dialog)
  useScreenComponents(dialog)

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
