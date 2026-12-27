import { createUIElement } from './material-components.mjs'
import { renderExistingChildren } from './render.mjs'
import type { ActionTile, ActionTileOptions } from './action-tile.types.mjs'

export type { ActionTile, ActionTileOptions } from './action-tile.types.mjs'

if (typeof document !== 'undefined') {
  const link = document.createElement('link')
  link.rel = 'stylesheet'
  link.href = new URL('./action-tile.css', import.meta.url).href
  document.head.append(link)
}

function joinClassNames(baseClassName: string, extraClassName: string): string {
  if (!extraClassName) {
    return baseClassName
  }

  return `${baseClassName} ${extraClassName}`
}

export function createActionTile({
  className = '',
  cellClassName = '',
  captionClassName = '',
  iconSrc = '',
  label = '',
  disabled = false,
  withCell = false,
  onClick,
}: ActionTileOptions = {}): ActionTile {
  const button = createUIElement('button')
  button.type = 'button'
  button.className = joinClassNames('ui-action-tile', className)
  button.disabled = Boolean(disabled)
  if (iconSrc) {
    const icon = document.createElement('img')
    icon.src = iconSrc
    icon.alt = ''
    icon.setAttribute('aria-hidden', 'true')
    button.append(icon)
  }

  const textSpan = document.createElement('span')
  textSpan.textContent = label
  button.append(textSpan)
  renderExistingChildren(button)
  if (onClick) {
    button.addEventListener('click', onClick)
  }

  if (!withCell) {
    return { root: button, button }
  }

  const cell = document.createElement('div')
  cell.className = joinClassNames('ui-action-tile-cell', cellClassName)
  const caption = document.createElement('span')
  caption.className = joinClassNames('ui-action-tile-caption', captionClassName)
  caption.setAttribute('aria-hidden', 'true')
  caption.textContent = '\u00a0'
  cell.append(button, caption)

  return { root: cell, button }
}
