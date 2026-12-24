import { townActionIcon } from './town-action-icons.mjs'
import { buttonContentMarkup, escapeUI } from './ui/primitives.mjs'
export const wordingFor = (inFrench) => (french, english) =>
  inFrench ? french : english
export const backAction = (wording) => ({
  action: 'back',
  label: wording('↩ Retour', '↩ Back'),
})
export const zoomActions = [
  { action: 'zoom-in', label: '＋ Zoom' },
  { action: 'zoom-out', label: '− Zoom' },
]
function townButtonMarkup(button, picture) {
  const classes = button.machine
    ? 'town-action town-machine-action'
    : 'town-action'
  return `<button data-ui="${button.action}" class="${classes}" ${button.disabled ? 'disabled' : ''}><img class="town-action-icon" src="${picture}" width="28" height="28" alt=""><span>${escapeUI(button.label)}</span></button>`
}
function contentMarkup({ label, prefix, icon, iconSrc }) {
  if (icon) return buttonContentMarkup({ label, icon })
  if (iconSrc) return buttonContentMarkup({ label, iconSrc })
  const lead = prefix ? `<span aria-hidden="true">${prefix} </span>` : ''
  return lead + escapeUI(label)
}
export function sceneActionMarkup(button) {
  if (button.townIcon) return townButtonMarkup(button, button.townIcon)
  const language = button.keepLanguage ? 'translate="no" ' : ''
  return `<button ${language}data-ui="${button.action}" ${button.disabled ? 'disabled' : ''} class="${button.primary ? 'primary' : ''}">${contentMarkup(button)}</button>`
}
export const townAction = (action, label, icon) => ({
  action,
  label,
  townIcon: townActionIcon(icon),
})
