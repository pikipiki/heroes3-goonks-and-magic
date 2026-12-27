import { createButtonSource } from './render.mjs'
function splitOption(option) {
  const choice = document.createElement('option')
  choice.value = String(option.value ?? '')
  choice.textContent = String(option.label ?? '')
  choice.defaultSelected = Boolean(option.selected)
  choice.disabled = Boolean(option.disabled)
  return choice
}
function applyAttributes(element, attributes) {
  for (const [name, value] of Object.entries(attributes)) {
    element.setAttribute(name, value)
  }
}
export function splitButtonNode({
  className = '',
  confirmChildren = [],
  confirmAttributes = {},
  selectMarker,
  menuLabel = 'Choose option',
  options = [],
  disabled = false,
} = {}) {
  const group = document.createElement('div')
  group.className = className
    ? `ui-split-button ${className}`
    : 'ui-split-button'
  group.setAttribute('data-ui-split-button', '')
  group.dataset['menuLabel'] = menuLabel
  const confirm = createButtonSource(disabled)
  confirm.type = 'button'
  confirm.className = 'primary'
  applyAttributes(confirm, confirmAttributes)
  confirm.append(...confirmChildren)
  const select = document.createElement('select')
  if (selectMarker !== undefined) {
    select.setAttribute(selectMarker, '')
  }
  select.append(...options.map(splitOption))
  group.append(confirm, select)
  return group
}
