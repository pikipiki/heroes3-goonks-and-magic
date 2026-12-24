import type { HostTranslate, InvitationCode } from './hosted-match-answer.mjs'
import { required } from './required-value.mjs'
import { createUIElement, createUIField } from './ui/material-components.mjs'

interface CodeHost extends Element {
  readonly value?: string
  readonly focus?: () => void
  readonly select?: () => void
}

const englishColors = [
  'Red',
  'Blue',
  'Tan',
  'Green',
  'Orange',
  'Purple',
  'Teal',
  'Pink',
]
const frenchColors = [
  'Rouge',
  'Bleu',
  'Beige',
  'Vert',
  'Orange',
  'Violet',
  'Turquoise',
  'Rose',
]

const codeLabel = (seat: number | undefined, translate: HostTranslate) =>
  seat === undefined
    ? translate('Invitation code', 'Code d’invitation')
    : translate(String(englishColors[seat]), String(frenchColors[seat]))

export function createCodeRow(
  { seat, code }: InvitationCode,
  translate: HostTranslate,
) {
  const row = document.createElement('label')
  const { element, input } = createUIField({ type: 'text' })
  const copy = createUIElement('button')
  input.type = 'text'
  input.readOnly = true
  input.value = code
  copy.type = 'button'
  copy.dataset.createMatch = 'copy'
  copy.textContent = translate('Copy code', 'Copier le code')
  row.append(codeLabel(seat, translate), element, copy)
  return row
}

function selectCode(host: CodeHost) {
  required(host.focus, 'invitation focus').call(host)
  required(host.select, 'invitation selection').call(host)
}

export function copyInvitation(button: Element, translate: HostTranslate) {
  const host: CodeHost = required(
    button.previousElementSibling,
    'invitation code',
  )
  if (!navigator.clipboard?.writeText) {
    selectCode(host)
    return
  }
  navigator.clipboard.writeText(String(host.value)).then(
    () => {
      button.textContent = translate('Copied', 'Copié')
    },
    () => selectCode(host),
  )
}
