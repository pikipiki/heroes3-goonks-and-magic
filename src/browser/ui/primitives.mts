import { getLanguage } from '../locale-state.mjs'

export interface ButtonContent {
  readonly label: string
  readonly icon?: string
  readonly iconSrc?: string
}

export interface ButtonOptions extends ButtonContent {
  readonly attributes?: string
  readonly variant?: string
  readonly disabled?: boolean
}

export interface IconButtonOptions {
  readonly label: string
  readonly attributes?: string
  readonly icon?: string
  readonly disabled?: boolean
}

export interface HeaderOptions {
  readonly title: unknown
  readonly titleId?: string
  readonly subtitle?: string
  readonly closeAttributes?: string
  readonly closeLabel?: string
}

export interface NoticeOptions {
  readonly message: unknown
  readonly tone?: string
}

export interface RadioChoice {
  readonly value: string
  readonly label?: string
  readonly iconSrc?: string | undefined
  readonly attributes?: string
  readonly disabled?: boolean
  readonly checked?: boolean
}

export interface RadioChoicesOptions {
  readonly name: string
  readonly label?: string
  readonly labelledBy?: string
  readonly choices?: readonly RadioChoice[]
  readonly className?: string
}

const entities: Readonly<Record<string, string>> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
}
const exitLabel = /^(?:[←↩]\s*)?(?:Back|Retour|Cancel|Annuler)$/iu

export const uiText = <Text,>(english: Text, french: Text): Text =>
  getLanguage() === 'fr' ? french : english

export const escapeUI = (value: unknown): string =>
  String(value ?? '').replace(/[&<>"']/g, (character) =>
    String(entities[character]),
  )

function buttonIconMarkup(icon: string, iconSrc: string): string {
  if (iconSrc)
    return `<span class="ui-button-icon ui-button-art" aria-hidden="true"><img src="${escapeUI(iconSrc)}" width="24" height="24" alt=""></span>`

  return icon
    ? `<span class="ui-button-icon" aria-hidden="true">${escapeUI(icon)}</span>`
    : ''
}

export function buttonContentMarkup({
  label,
  icon = '',
  iconSrc = '',
}: ButtonContent): string {
  return `${buttonIconMarkup(icon, iconSrc)}<span class="ui-button-label">${escapeUI(label)}</span>`
}

export function buttonMarkup({
  label,
  attributes = '',
  variant = 'tonal',
  icon = '',
  iconSrc = '',
  disabled = false,
}: ButtonOptions): string {
  return `<button type="button" class="ui-button" data-ui-variant="${escapeUI(variant)}" ${attributes} ${disabled ? 'disabled' : ''}>${buttonContentMarkup({ label, icon, iconSrc })}</button>`
}

export function iconButtonMarkup({
  label,
  attributes = '',
  icon = '✕',
  disabled = false,
}: IconButtonOptions): string {
  return `<button type="button" class="ui-icon-button" aria-label="${escapeUI(label)}" ${attributes} ${disabled ? 'disabled' : ''}><span aria-hidden="true">${icon}</span></button>`
}

export function screenHeaderMarkup({
  title,
  titleId = '',
  subtitle = '',
  closeAttributes = '',
  closeLabel = uiText('Close', 'Fermer'),
}: HeaderOptions): string {
  return `<header class="ui-screen-header"><div class="ui-heading"><h2 ${titleId ? `id="${escapeUI(titleId)}"` : ''}>${escapeUI(title)}</h2>${subtitle ? `<p>${escapeUI(subtitle)}</p>` : ''}</div>${closeAttributes ? iconButtonMarkup({ label: closeLabel, attributes: closeAttributes }) : ''}</header>`
}

export const actionDockMarkup = (content: string): string =>
  `<footer class="ui-action-dock" data-ui-actions>${content}</footer>`

export const noticeMarkup = ({
  message,
  tone = 'info',
}: NoticeOptions): string =>
  `<p class="ui-notice" data-ui-tone="${escapeUI(tone)}" role="${tone === 'error' ? 'alert' : 'status'}">${escapeUI(message)}</p>`

function defaultVariant(button: HTMLElement): string {
  if (exitLabel.test(button.textContent.trim())) return 'tonal'

  return button.classList.contains('primary') ? 'filled' : 'tonal'
}

export function decorateButton<Control extends HTMLElement>(
  button: Control,
  {
    icon = false,
    variant,
  }: { readonly icon?: boolean; readonly variant?: string } = {},
): Control {
  button.classList.add(icon ? 'ui-icon-button' : 'ui-button')
  const { className } = button
  button.className = className
  if (!icon) button.dataset.uiVariant = variant || defaultVariant(button)

  return button
}

const radioChoiceMarkup = (
  name: string,
  {
    value,
    label = '',
    iconSrc = '',
    attributes = '',
    disabled = false,
    checked = false,
  }: RadioChoice,
): string =>
  `<label><input type="radio" name="${escapeUI(name)}" value="${escapeUI(value)}" ${attributes} ${disabled ? 'disabled' : ''} ${checked ? 'checked' : ''}><span class="ui-radio-label">${iconSrc ? `<img class="ui-radio-choice-icon" src="${escapeUI(iconSrc)}" alt="" aria-hidden="true" width="60" height="24">` : ''}<span>${escapeUI(label)}</span></span></label>`

export function radioChoicesMarkup({
  name,
  label = '',
  labelledBy = '',
  choices = [],
  className = '',
}: RadioChoicesOptions): string {
  return `<div data-ui-radio-group role="radiogroup" ${labelledBy ? `aria-labelledby="${escapeUI(labelledBy)}"` : `aria-label="${escapeUI(label || name)}"`} class="ui-radio-choices ${escapeUI(className)}" style="--ui-choice-count:${Math.max(1, choices.length)}">${choices.map((choice) => radioChoiceMarkup(name, choice)).join('')}</div>`
}
