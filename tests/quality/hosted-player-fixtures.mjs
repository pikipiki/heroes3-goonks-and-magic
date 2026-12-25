import { within } from 'storybook/test'
import { playerControls } from './mobile-user-fixtures.mjs'

const loadingMessages = [
  'Vérification de l’accès…',
  'Checking access…',
  'En attente du serveur dédié…',
  'Waiting for the dedicated server…',
  'Démarrage de la partie dédiée…',
  'Starting the dedicated match…',
  'Connexion à la partie…',
  'Connecting to the match…',
  'Chargement de la partie…',
  'Loading the match…',
  'Nouvelle tentative de connexion…',
  'Retrying the connection…',
]

const namedButton = (area, name) => within(area).getByRole('button', { name })

export function loadingNotice(container) {
  const notices = within(container)
    .queryAllByRole('status', { hidden: true })
    .filter((status) => loadingMessages.includes(status.textContent))
  if (notices.length > 1) throw new Error('Several loading notices are shown')
  return notices[0] ?? null
}

export const codeField = (container) =>
  within(container).getByLabelText(
    /^(?:Code d’invitation|Invitation code|Code personnel de reprise|Personal resume code)$/u,
  )

export async function enterCode(container, code) {
  const { user } = playerControls(container)
  const field = codeField(container)
  await user.clear(field)
  await user.click(field)
  if (code) await user.paste(code)
}

export const joinControl = (container) =>
  namedButton(
    container,
    /^(?:Rejoindre la partie|Join match|Join game|Reprendre ma place|Resume my seat)$/u,
  )

export async function submitHostedCode(container) {
  const { user } = playerControls(container)

  await user.click(joinControl(container))
}

export const personalCode = (container) =>
  namedButton(container, /^(?:Mon code personnel|My personal code)$/u)

export const invitationCode = (container) =>
  namedButton(container, 'Invitation')

export const savedGameButton = (container, identifier) =>
  within(container).queryByRole('button', {
    name: new RegExp(`#${identifier.slice(0, 6)}`, 'u'),
  })

export const emptyLibrary = (container) =>
  within(container).queryByText(
    /^(?:Aucune partie mémorisée sur cet appareil|No games saved on this device)\.$/u,
  )

export function deletionDialog(container) {
  const title = within(container).getByRole('heading', {
    hidden: true,
    name: /^(?:Supprimer cette partie|Delete this game) ?\?$/u,
  })
  const dialog = title.closest('dialog')
  const button = (name) =>
    within(dialog).getByRole('button', { hidden: true, name })
  return {
    dialog,
    cancel: button(/^(?:Annuler|Cancel)$/u),
    confirm: button(/^(?:Supprimer|Delete)$/u),
  }
}
