import { within } from 'storybook/test'
import { playerControls } from './mobile-user-fixtures.mts'

import type { HostedDeletionControls } from './hosted-player-fixtures.types.mts'
import type { ControlName } from './mobile-user-fixtures.types.mts'

const loadingMessages: readonly (string | null)[] = [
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

const namedButton: (
  area: HTMLElement,
  name: ControlName,
) => HTMLButtonElement = (area, name) =>
  within(area).getByRole<HTMLButtonElement>('button', { name })

export function loadingNotice(container: HTMLElement): HTMLElement | null {
  const notices = within(container)
    .queryAllByRole('status', { hidden: true })
    .filter((status) => loadingMessages.includes(status.textContent))
  if (notices.length > 1) throw new Error('Several loading notices are shown')
  return notices[0] ?? null
}

export const codeField: (container: HTMLElement) => HTMLInputElement = (
  container,
) =>
  within(container).getByLabelText<HTMLInputElement>(
    /^(?:Code d’invitation|Invitation code|Code personnel de reprise|Personal resume code)$/u,
  )

export async function enterCode(
  container: HTMLElement,
  code?: string,
): Promise<void> {
  const { user } = playerControls(container)
  const field = codeField(container)
  await user.clear(field)
  await user.click(field)
  if (code) await user.paste(code)
}

export const joinControl: (container: HTMLElement) => HTMLButtonElement = (
  container,
) =>
  namedButton(
    container,
    /^(?:Rejoindre la partie|Join match|Join game|Reprendre ma place|Resume my seat)$/u,
  )

export async function submitHostedCode(container: HTMLElement): Promise<void> {
  const { user } = playerControls(container)

  await user.click(joinControl(container))
}

export const personalCode: (container: HTMLElement) => HTMLButtonElement = (
  container,
) => namedButton(container, /^(?:Mon code personnel|My personal code)$/u)

export const invitationCode: (container: HTMLElement) => HTMLButtonElement = (
  container,
) => namedButton(container, 'Invitation')

export const savedGameButton: (
  container: HTMLElement,
  identifier: string,
) => HTMLButtonElement | null = (container, identifier) =>
  within(container).queryByRole<HTMLButtonElement>('button', {
    name: new RegExp(`#${identifier.slice(0, 6)}`, 'u'),
  })

export const emptyLibrary: (container: HTMLElement) => HTMLElement | null = (
  container,
) =>
  within(container).queryByText(
    /^(?:Aucune partie mémorisée sur cet appareil|No games saved on this device)\.$/u,
  )

export function deletionDialog(container: HTMLElement): HostedDeletionControls {
  const title = within(container).getByRole('heading', {
    hidden: true,
    name: /^(?:Supprimer cette partie|Delete this game) ?\?$/u,
  })
  const dialog = title.closest('dialog')

  if (dialog === null) {
    throw new Error('Missing fixture deletion dialog')
  }

  const button: (name: ControlName) => HTMLButtonElement = (name) =>
    within(dialog).getByRole<HTMLButtonElement>('button', {
      hidden: true,
      name,
    })
  return {
    dialog,
    cancel: button(/^(?:Annuler|Cancel)$/u),
    confirm: button(/^(?:Supprimer|Delete)$/u),
  }
}
