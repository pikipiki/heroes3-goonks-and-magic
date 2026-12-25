import { escapeUI } from './primitives.mjs'

export interface SplitButtonOption {
  readonly value?: unknown
  readonly label?: unknown
  readonly selected?: unknown
  readonly disabled?: unknown
}

export interface SplitButtonOptions {
  readonly className?: string
  readonly confirmHtml?: string
  readonly confirmAttributes?: string
  readonly selectAttributes?: string
  readonly menuLabel?: string
  readonly options?: readonly SplitButtonOption[]
  readonly disabled?: boolean
}

export function splitButtonMarkup({
  className = '',
  confirmHtml = '',
  confirmAttributes = '',
  selectAttributes = '',
  menuLabel = 'Choose option',
  options = [],
  disabled = false,
}: SplitButtonOptions = {}): string {
  const classes = ['ui-split-button', className].filter(Boolean).join(' ')
  const optionMarkup = options
    .map(
      (option) =>
        `<option value="${escapeUI(option.value ?? '')}" ${option.selected ? 'selected' : ''} ${option.disabled ? 'disabled' : ''}>${escapeUI(option.label ?? '')}</option>`,
    )
    .join('')

  return `<div class="${escapeUI(classes)}" data-ui-split-button data-menu-label="${escapeUI(menuLabel)}"><button type="button" class="primary" ${confirmAttributes} ${disabled ? 'disabled' : ''}>${confirmHtml}</button><select ${selectAttributes}>${optionMarkup}</select></div>`
}
