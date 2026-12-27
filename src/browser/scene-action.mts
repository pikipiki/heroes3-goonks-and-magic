import { townActionIcon } from './town-action-icons.mjs'
import { createButtonSource } from './ui/render.mjs'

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

const SCENE_ICON_SIZE = 24
const TOWN_ICON_SIZE = 28

function actionPicture(source: string, size: number): HTMLImageElement {
  const picture = document.createElement('img')
  picture.src = source
  picture.width = size
  picture.height = size
  picture.alt = ''

  return picture
}

function townButton(
  button: HTMLButtonElement,
  action: SceneAction,
  source: string,
): void {
  button.className = action.machine
    ? 'town-action town-machine-action'
    : 'town-action'
  const picture = actionPicture(source, TOWN_ICON_SIZE)
  picture.className = 'town-action-icon'
  const label = document.createElement('span')
  label.textContent = action.label
  button.append(picture, label)
}

function actionSymbol(action: SceneAction): HTMLSpanElement | null {
  const { icon, iconSrc } = action
  if (icon) {
    const symbol = document.createElement('span')
    symbol.className = 'ui-button-icon'
    symbol.setAttribute('aria-hidden', 'true')
    symbol.textContent = icon

    return symbol
  }

  if (!iconSrc) {
    return null
  }

  const symbol = document.createElement('span')
  symbol.className = 'ui-button-icon ui-button-art'
  symbol.setAttribute('aria-hidden', 'true')
  symbol.append(actionPicture(iconSrc, SCENE_ICON_SIZE))

  return symbol
}

function appendActionContent(
  button: HTMLButtonElement,
  action: SceneAction,
): void {
  const { label, prefix } = action
  const decoration = actionSymbol(action)
  if (decoration) {
    const caption = document.createElement('span')
    caption.className = 'ui-button-label'
    caption.textContent = label
    button.append(decoration, caption)

    return
  }

  if (prefix) {
    const symbol = document.createElement('span')
    symbol.setAttribute('aria-hidden', 'true')
    symbol.textContent = `${prefix} `
    button.append(symbol)
  }

  button.append(label)
}

export function sceneActionNode(action: SceneAction): HTMLButtonElement {
  const button = createButtonSource(Boolean(action.disabled))
  if (action.keepLanguage && !action.townIcon) {
    button.setAttribute('translate', 'no')
  }

  button.dataset['ui'] = action.action
  if (action.townIcon) {
    townButton(button, action, action.townIcon)
  } else {
    button.className = action.primary ? 'primary' : ''
    appendActionContent(button, action)
  }

  return button
}

export const townAction = (
  action: string,
  label: string,
  icon: string,
): SceneAction => ({ action, label, townIcon: townActionIcon(icon) })
