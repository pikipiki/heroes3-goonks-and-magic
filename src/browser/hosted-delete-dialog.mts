import type { HostTranslate } from './hosted-match-answer.mjs'
import { elementIn } from './hosted-match-form.mjs'
import { renderMarkup } from './ui/material-components.mjs'

const dialogMarkup =
  '<header><h2 id="hosted-delete-title"></h2></header><div class="hosted-delete-body"><p data-delete-name></p><p data-delete-help></p><div class="hosted-match-actions"><button type="button" data-delete-cancel data-native-click autofocus></button><button type="button" data-delete-confirm data-native-click class="hosted-delete"></button></div></div>'

export function createDeleteDialog(translate: HostTranslate) {
  const dialog = document.createElement('dialog')
  dialog.className = 'hosted-delete-dialog'
  dialog.setAttribute('aria-labelledby', 'hosted-delete-title')
  renderMarkup(dialog, dialogMarkup)
  elementIn(dialog, 'h2').textContent = translate(
    'Delete this game?',
    'Supprimer cette partie ?',
  )
  elementIn(dialog, '[data-delete-help]').textContent = translate(
    'The save and access for every player will be removed from the server.',
    'La sauvegarde et les accès de tous les joueurs seront supprimés du serveur.',
  )
  const name = elementIn(dialog, '[data-delete-name]')
  const cancel = elementIn<HTMLButtonElement>(dialog, '[data-delete-cancel]')
  const confirm = elementIn<HTMLButtonElement>(dialog, '[data-delete-confirm]')
  cancel.textContent = translate('Cancel', 'Annuler')
  confirm.textContent = translate('Delete', 'Supprimer')

  return {
    dialog,
    name,
    cancel,
    confirm,
    setBusy(busy: boolean) {
      confirm.disabled = cancel.disabled = busy
      confirm.textContent = busy
        ? translate('Deleting…', 'Suppression…')
        : translate('Delete', 'Supprimer')
      if (busy) dialog.setAttribute('aria-busy', 'true')
      else dialog.removeAttribute('aria-busy')
    },
  }
}

export type DeleteDialog = ReturnType<typeof createDeleteDialog>
