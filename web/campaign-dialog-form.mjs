import { campaignMediaPicture } from './campaign-media.mjs'
import { plainGameText } from './game-text.mjs'
import { getLanguage } from './locale-state.mjs'
import { required } from './required-value.mjs'
import { createUIField } from './ui/material-components.mjs'
const iconSize = 96
const largestInteger = 2147483647
const smallestInteger = -2147483648
const textLimit = 2048
export function campaignDialogDraft(model) {
  return {
    queryId: model.queryId,
    selection:
      model.draft?.selection ??
      model.selection ??
      model.initial ??
      model.choices?.[0]?.value ??
      0,
    text: model.draft?.text || '',
  }
}
function addIcon(icons, rect) {
  const canvas = document.createElement('canvas')
  canvas.width = iconSize
  canvas.height = iconSize
  icons.push({ canvas, rect })
  return canvas
}
function createTextField({ draft, saveDraft }, caption) {
  const label = document.createElement('label')
  const title = document.createElement('span')
  const { element, input } = createUIField({ type: 'text' })
  title.textContent = plainGameText(caption)
  input.type = 'text'
  input.dataset.campaignInput = ''
  input.autocomplete = 'off'
  input.autocapitalize = 'none'
  input.setAttribute('autocorrect', 'off')
  input.enterKeyHint = 'done'
  input.spellcheck = false
  input.maxLength = 511
  input.value = draft.text
  input.addEventListener('input', () => {
    draft.text = input.value
    saveDraft()
  })
  label.append(title, element)
  return label
}
const isLoosePicture = ({ kind, choices }, index) =>
  kind !== 'pictures' || index >= required(choices, 'campaign choices').length
function createPictures({ model, icons }) {
  const pictures = document.createElement('div')
  pictures.className = 'campaign-dialog-pictures'
  for (const [index, picture] of (model.pictures || []).entries()) {
    if (!picture.rect || !isLoosePicture(model, index)) continue
    const frame = document.createElement('figure')
    const original = campaignMediaPicture(picture)
    if (original) frame.append(original)
    else {
      const canvas = addIcon(icons, picture.rect)
      canvas.setAttribute('aria-label', picture.hint || picture.label || '')
      frame.append(canvas)
    }
    pictures.append(frame)
  }
  return pictures
}
function createChoiceText(choice) {
  const copy = document.createElement('span')
  const title = document.createElement('strong')
  title.textContent = plainGameText(choice.label)
  copy.append(title)
  if (choice.hint) {
    const hint = document.createElement('small')
    hint.textContent = plainGameText(choice.hint)
    copy.append(hint)
  }
  return copy
}
function createChoiceField({ model, draft, saveDraft }, { value }) {
  const multiple = model.kind === 'checklist' && model.multiple
  const type = multiple ? 'checkbox' : 'radio'
  const name = `campaign-choice-${model.queryId}`
  const checked = multiple
    ? (draft.selection & value) !== 0
    : draft.selection === value
  const { element, input } = createUIField({
    type,
    name,
    value: String(value),
    defaultChecked: checked,
  })
  input.type = type
  input.name = name
  input.value = String(value)
  input.dataset.campaignChoice = String(value)
  input.checked = checked
  input.addEventListener('change', () => {
    if (!multiple) draft.selection = value
    else if (input.checked) draft.selection |= value
    else draft.selection &= ~value
    saveDraft()
  })
  return element
}
function createChoices(context, choices) {
  const { model, icons } = context
  const fieldset = document.createElement('fieldset')
  const legend = document.createElement('legend')
  legend.textContent =
    plainGameText(model.choiceLabel) ||
    (getLanguage() === 'fr' ? 'Choix' : 'Choices')
  fieldset.append(legend)
  for (const [index, choice] of choices.entries()) {
    const label = document.createElement('label')
    label.append(createChoiceField(context, choice), createChoiceText(choice))
    const rect = model.kind === 'pictures' && model.pictures?.[index]?.rect
    if (rect) {
      const canvas = addIcon(icons, rect)
      canvas.setAttribute('aria-hidden', 'true')
      label.append(canvas)
    }
    fieldset.append(label)
  }
  return fieldset
}
export function renderCampaignDialogForm(
  model,
  draft,
  { confirm, icons, onDraft = () => {} },
) {
  const context = {
    model,
    draft,
    icons,
    saveDraft: () => {
      onDraft({ ...draft })
    },
  }
  const form = document.createElement('form')
  form.className = 'campaign-dialog-form'
  form.dataset.kind = String(model.kind)
  form.addEventListener('submit', (event) => {
    event.preventDefault()
    confirm()
  })
  if (model.inputLabel) form.append(createTextField(context, model.inputLabel))
  const pictures = createPictures(context)
  if (pictures.childElementCount) form.append(pictures)
  if (model.choices?.length) form.append(createChoices(context, model.choices))
  return form
}
const isInteger = (value, lowest) =>
  Number.isInteger(value) && value >= lowest && value <= largestInteger
const isValidAnswer = ({ queryId, selection, text }) =>
  isInteger(queryId, 0) &&
  isInteger(selection, smallestInteger) &&
  typeof text === 'string' &&
  !text.includes('\0')
function sendAnswer(answer, engine, send) {
  if (!isValidAnswer(answer)) return false
  const { queryId, selection, text } = answer
  const bytes = new TextEncoder().encode(text)
  if (bytes.length > textLimit) return false
  const pointer = engine._malloc(bytes.length + 1)
  if (!pointer) return false
  try {
    engine.HEAPU8.set(bytes, pointer)
    engine.HEAPU8[pointer + bytes.length] = 0
    send(queryId, selection, pointer)
    return true
  } finally {
    engine._free(pointer)
  }
}
export function sendCampaignDialogReply(answer, engine = window.Module) {
  if (!engine?._vcmiMobileCampaignReply) return false
  return sendAnswer(answer, engine, engine._vcmiMobileCampaignReply)
}
export function sendCampaignDialogDraft(answer, engine = window.Module) {
  if (!engine?._vcmiMobileCampaignDraft) return false
  return sendAnswer(answer, engine, engine._vcmiMobileCampaignDraft)
}
