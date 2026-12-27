import {
  cancelLabel,
  confirmLabel,
  dialogLines,
  dialogTitle,
  gameText,
} from './dialog-labels.mjs'
import { isCommander, isSummary, localized } from './dialog-state.mjs'
import { getLanguage } from './locale-state.mjs'
import { createCommanderChoiceField } from './ui/commander-skill.mjs'
import { creatureStatRows } from './ui/data-display.mjs'
import {
  readMessage,
  renderMaterialNodes,
  showCommanderSummaryFacts,
  showCommanderSummaryName,
} from './ui/mui-runtime.mjs'
import { createUIElement } from './ui/material-components.mjs'

import type { CampaignIcon } from './campaign-dialog-form.mjs'
import type {
  DialogChoice,
  DialogData,
  DialogUnit,
  NativeDialogState,
} from './dialog-state.mjs'
import type { CommanderSummaryFact } from '../pages/CommanderSummary/mountCommanderSummary.types.js'
import type { CreatureStatRow } from './ui/data-display.types.mjs'

export interface DialogView {
  readonly state: NativeDialogState
  readonly data: DialogData
  readonly inspect: number
  readonly treeOpen: boolean
}

const COMMANDER_SUMMARY_FIELDS = new Set([
  'attack',
  'defense',
  'damage',
  'health',
])

export const showsTree = ({ treeOpen, data }: DialogView) =>
  treeOpen && !!data.commanderTree

export const showsPicker = ({ state, data, treeOpen }: DialogView) =>
  isCommander(state) && !!data.choices?.length && !treeOpen

function createCanvas(width: number, height: number, className?: string) {
  const canvas = document.createElement('canvas')
  if (className) canvas.className = className

  canvas.width = width
  canvas.height = height

  return canvas
}

function createParagraph(text: string) {
  const paragraph = document.createElement('p')
  paragraph.textContent = text

  return paragraph
}

function createButton(note: string, label: string) {
  const button = createUIElement('button')
  button.type = 'button'
  button.dataset[note] = ''
  button.textContent = label

  return button
}

function createChoice(
  { data, inspect }: DialogView,
  choice: DialogChoice,
  index: number,
) {
  const summary = isSummary(data)
  const inspectable = choice.inspectable || (summary && !!choice.description)
  const item = createUIElement(
    choice.selectable || inspectable ? 'button' : 'article',
  )
  item.className = 'dialog-choice'
  if (item instanceof HTMLButtonElement) item.type = 'button'

  if (choice.selectable) {
    item.dataset['dialogChoice'] = String(index)
    item.setAttribute('aria-pressed', String(!!choice.selected))
  }

  if (inspectable) {
    item.dataset['dialogInfo'] = String(index)
    item.setAttribute('aria-controls', 'dialog-choice-description')
    item.title = summary
      ? localized(
          'Read this artifact’s effects',
          'Lire les effets de cet artefact',
        )
      : localized(
          'Read this skill description',
          'Lire la description de cette compétence',
        )
    item.setAttribute('aria-pressed', String(index === inspect))
  }

  const canvas = createCanvas(96, 96)
  canvas.setAttribute('aria-hidden', 'true')
  const label = document.createElement('strong')
  label.textContent = gameText(choice.label) || 'Reward'
  item.append(canvas, label)

  return { item, canvas }
}

export function createChoices(view: DialogView, icons: CampaignIcon[]) {
  const { state, data, inspect } = view
  const { choices = [] } = data
  const list = document.createElement('div')
  list.className = 'dialog-choices'
  if (showsPicker(view)) {
    const selected =
      state.dialogKind === 'commander'
        ? inspect
        : choices.findIndex((choice) => choice.selected)
    const language = getLanguage()
    const field = createCommanderChoiceField(choices, selected, {
      label: readMessage('commanderChoice.label', language),
      prompt: readMessage('commanderChoice.prompt', language),
    })
    renderMaterialNodes(list, [field])

    return list
  }

  for (const [index, choice] of choices.entries()) {
    const { item, canvas } = createChoice(view, choice, index)
    list.append(item)
    icons.push({ canvas, rect: choice.rect })
  }

  return list
}

export function createHeader({ state, data, treeOpen }: DialogView) {
  const header = document.createElement('header')
  const title = document.createElement('h2')
  title.id = 'dialog-presentation-title'
  title.textContent = dialogTitle(state, data) ?? null
  header.append(title)
  if (data.commanderTree) {
    const label = treeOpen
      ? localized('Back', 'Retour')
      : localized('Specialization tree', 'Arbre de spécialisation')
    const toggle = createButton('commanderTree', label)
    toggle.classList.add(treeOpen ? 'back-button' : 'primary')
    toggle.setAttribute('aria-pressed', String(treeOpen))
    header.append(toggle)
  }

  return header
}

function describeCommanderFact([
  field,
  label,
  shortLabel,
  amount,
]: CreatureStatRow): CommanderSummaryFact {
  const value = String(amount)

  return { field, label, shortLabel, value }
}

function createSummary(unit: DialogUnit): HTMLElement {
  const summary = document.createElement('section')
  summary.className = 'commander-summary'
  const preview = createCanvas(192, 240, 'commander-preview')
  preview.setAttribute('aria-label', unit.name)
  const heading = document.createElement('h3')
  const stats = document.createElement('div')
  stats.className = 'commander-summary__facts'
  const name = gameText(unit.name)
  const language = getLanguage()
  const speed = String(unit.speed)
  const speedWord = readMessage('creatureStat.speed', language)
  const speedLabel = `${speedWord}: ${speed}`
  const speedText = readMessage('commanderSummary.speedText', language).replace(
    '{value}',
    speed,
  )
  const rows = creatureStatRows(unit).filter(([field]) =>
    COMMANDER_SUMMARY_FIELDS.has(field),
  )
  const facts = rows.map(describeCommanderFact)
  summary.append(preview, heading, stats)
  showCommanderSummaryName(heading, { name, speedLabel, speedText })
  showCommanderSummaryFacts(stats, facts)

  return summary
}

function createDescription(view: DialogView) {
  const { state, data, inspect } = view
  const { choices = [] } = data
  const inspected = state.dialogKind === 'commander' || isSummary(data)
  const chosen = inspected
    ? choices[inspect]
    : choices.find(({ selected }) => selected)
  if (!chosen?.description && !showsPicker(view)) return []

  const description = createParagraph(
    gameText(chosen?.description) ||
      localized(
        'Choose a skill to read its effects.',
        'Choisis une compétence pour lire ses effets.',
      ),
  )
  description.className = 'dialog-choice-description'
  description.id = 'dialog-choice-description'
  description.setAttribute('aria-live', 'polite')

  return [description]
}

function createObjectPicture({ visitedObject, scriptDialog }: DialogData) {
  if (!visitedObject || scriptDialog?.kind === 'bitmap') return []

  const picture = createCanvas(192, 160, 'visited-object-art')
  picture.setAttribute('aria-label', visitedObject)

  return [picture]
}

export function createCopy(view: DialogView) {
  const { state, data } = view
  const content = document.createElement('div')
  content.className = 'dialog-copy'
  if (data.unit) content.append(createSummary(data.unit))

  content.append(
    ...createObjectPicture(data),
    ...dialogLines(state, data).map(createParagraph),
    ...createDescription(view),
  )

  return content
}

export const createMissingResources = () =>
  createParagraph(
    localized('Not enough resources.', 'Ressources insuffisantes.'),
  )

export function createActions(view: DialogView) {
  const { state, data, treeOpen } = view
  const { dialogKind } = state
  const commander = dialogKind === 'commander'
  const actions = document.createElement('footer')
  const confirm = createUIElement('button')
  confirm.type = 'button'
  confirm.className = 'primary'
  confirm.dataset['dialogConfirm'] = ''
  confirm.textContent = confirmLabel(state, data, showsTree(view))
  confirm.disabled = dialogKind === 'shipyard' && !!data.confirmDisabled
  actions.append(confirm)
  if (commander && !treeOpen)
    actions.append(createButton('dialogClassic', 'Classic view'))

  const { scriptDialog } = data
  const canCancel = scriptDialog ? scriptDialog.canCancel : data.cancel
  if (canCancel && !commander)
    actions.append(createButton('dialogCancel', cancelLabel(state, data)))

  return actions
}
