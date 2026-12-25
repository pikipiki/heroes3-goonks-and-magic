import { townActionIcon } from './town-action-icons.mjs'
import { buttonContentMarkup, escapeUI } from './ui/primitives.mjs'

export interface SceneAction {
  readonly action: string
  readonly label: string
  readonly primary?: boolean
  readonly disabled?: boolean
  readonly prefix?: string
  readonly icon?: string
  readonly iconSrc?: string
  readonly townIcon?: string
  readonly machine?: boolean
  readonly keepLanguage?: boolean
}

export type Wording = (french: string, english: string) => string

export const wordingFor =
  (inFrench: boolean): Wording =>
  (french, english) =>
    inFrench ? french : english

export const backAction = (wording: Wording): SceneAction => ({
  action: 'back',
  label: wording('↩ Retour', '↩ Back'),
})

export const zoomActions: readonly SceneAction[] = [
  { action: 'zoom-in', label: '＋ Zoom' },
  { action: 'zoom-out', label: '− Zoom' },
]

function townButtonMarkup(button: SceneAction, picture: string): string {
  const classes = button.machine
    ? 'town-action town-machine-action'
    : 'town-action'

  return `<button data-ui="${button.action}" class="${classes}" ${button.disabled ? 'disabled' : ''}><img class="town-action-icon" src="${picture}" width="28" height="28" alt=""><span>${escapeUI(button.label)}</span></button>`
}

function contentMarkup({ label, prefix, icon, iconSrc }: SceneAction): string {
  if (icon) return buttonContentMarkup({ label, icon })

  if (iconSrc) return buttonContentMarkup({ label, iconSrc })

  const lead = prefix ? `<span aria-hidden="true">${prefix} </span>` : ''

  return lead + escapeUI(label)
}

export function sceneActionMarkup(button: SceneAction): string {
  if (button.townIcon) return townButtonMarkup(button, button.townIcon)

  const language = button.keepLanguage ? 'translate="no" ' : ''

  return `<button ${language}data-ui="${button.action}" ${button.disabled ? 'disabled' : ''} class="${button.primary ? 'primary' : ''}">${contentMarkup(button)}</button>`
}

export const townAction = (
  action: string,
  label: string,
  icon: string,
): SceneAction => ({ action, label, townIcon: townActionIcon(icon) })
