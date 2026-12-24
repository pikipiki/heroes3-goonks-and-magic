import type { DialogRect } from './dialog-state.mjs'
import {
  campaignMediaPicture,
  type CampaignPicture,
} from './campaign-media.mjs'
import { plainGameText } from './game-text.mjs'
import { getLanguage } from './locale-state.mjs'
import { required } from './required-value.mjs'
import { createUIField } from './ui/material-components.mjs'

export interface CampaignDraft {
  queryId: number
  selection: number
  text: string
}

interface CampaignChoice {
  readonly value: number
  readonly label?: string
  readonly hint?: string
}

interface FramedPicture extends CampaignPicture {
  readonly rect?: DialogRect
}

export interface CampaignDialogModel {
  readonly queryId: number
  readonly kind?: string
  readonly multiple?: boolean
  readonly selection?: number
  readonly initial?: number
  readonly inputLabel?: string
  readonly choiceLabel?: string
  readonly choices?: readonly CampaignChoice[]
  readonly pictures?: readonly FramedPicture[]
  readonly draft?: { readonly selection?: number; readonly text?: string }
}

export interface CampaignIcon {
  readonly canvas: HTMLCanvasElement
  readonly rect: DialogRect | undefined
}

interface FormOptions {
  readonly confirm: () => void
  readonly icons: CampaignIcon[]
  readonly onDraft?: (draft: CampaignDraft) => unknown
}

interface FormContext {
  readonly model: CampaignDialogModel
  readonly draft: CampaignDraft
  readonly icons: CampaignIcon[]
  readonly saveDraft: () => void
}

type SendAnswer = (queryId: number, selection: number, text: number) => void

interface CampaignMemory {
  readonly HEAPU8: Uint8Array
  readonly _malloc: (size: number) => number
  readonly _free: (pointer: number) => void
}

export type CampaignModule =
  | (CampaignMemory & {
      readonly _vcmiMobileCampaignReply?: SendAnswer
      readonly _vcmiMobileCampaignDraft?: SendAnswer
    })
  | {
      readonly _vcmiMobileCampaignReply?: undefined
      readonly _vcmiMobileCampaignDraft?: undefined
    }

const iconSize = 96
const largestInteger = 2147483647
const smallestInteger = -2147483648
const textLimit = 2048

export function campaignDialogDraft(model: CampaignDialogModel): CampaignDraft {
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

function addIcon(icons: CampaignIcon[], rect: DialogRect | undefined) {
  const canvas = document.createElement('canvas')
  canvas.width = iconSize
  canvas.height = iconSize
  icons.push({ canvas, rect })
  return canvas
}

function createTextField({ draft, saveDraft }: FormContext, caption: string) {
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

const isLoosePicture = (
  { kind, choices }: CampaignDialogModel,
  index: number,
) =>
  kind !== 'pictures' || index >= required(choices, 'campaign choices').length

function createPictures({ model, icons }: FormContext) {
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

function createChoiceText(choice: CampaignChoice) {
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

function createChoiceField(
  { model, draft, saveDraft }: FormContext,
  { value }: CampaignChoice,
) {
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

function createChoices(
  context: FormContext,
  choices: readonly CampaignChoice[],
) {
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
  model: CampaignDialogModel,
  draft: CampaignDraft,
  { confirm, icons, onDraft = () => {} }: FormOptions,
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

const isInteger = (value: number, lowest: number) =>
  Number.isInteger(value) && value >= lowest && value <= largestInteger

const isValidAnswer = ({ queryId, selection, text }: CampaignDraft) =>
  isInteger(queryId, 0) &&
  isInteger(selection, smallestInteger) &&
  typeof text === 'string' &&
  !text.includes('\0')

function sendAnswer(
  answer: CampaignDraft,
  engine: CampaignMemory,
  send: SendAnswer,
) {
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

export function sendCampaignDialogReply(
  answer: CampaignDraft,
  engine: CampaignModule | null | undefined = window.Module,
) {
  if (!engine?._vcmiMobileCampaignReply) return false
  return sendAnswer(answer, engine, engine._vcmiMobileCampaignReply)
}

export function sendCampaignDialogDraft(
  answer: CampaignDraft,
  engine: CampaignModule | null | undefined = window.Module,
) {
  if (!engine?._vcmiMobileCampaignDraft) return false
  return sendAnswer(answer, engine, engine._vcmiMobileCampaignDraft)
}
