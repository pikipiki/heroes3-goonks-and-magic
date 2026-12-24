import { escapeUI } from './primitives.mjs'
export function splitButtonMarkup({
  className = '',
  confirmHtml = '',
  confirmAttributes = '',
  selectAttributes = '',
  menuLabel = 'Choose option',
  options = [],
  disabled = false,
} = {}) {
  const classes = ['ui-split-button', className].filter(Boolean).join(' ')
  const optionMarkup = options
    .map(
      (option) =>
        `<option value="${escapeUI(option.value ?? '')}" ${option.selected ? 'selected' : ''} ${option.disabled ? 'disabled' : ''}>${escapeUI(option.label ?? '')}</option>`,
    )
    .join('')
  return `<div class="${escapeUI(classes)}" data-ui-split-button data-menu-label="${escapeUI(menuLabel)}"><button type="button" class="primary" ${confirmAttributes} ${disabled ? 'disabled' : ''}>${confirmHtml}</button><select ${selectAttributes}>${optionMarkup}</select></div>`
}
