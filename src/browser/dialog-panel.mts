import { showsPicker, showsTree } from './dialog-content.mjs'
import type { DialogView } from './dialog-content.mjs'
import { disposeMaterialRoot } from './ui/mui-runtime.mjs'

const controlsOf = (panel: Element) =>
  panel.querySelectorAll<HTMLButtonElement | HTMLInputElement>('button,input')

export function holdPanel(panel: HTMLElement) {
  panel.dataset['waiting'] = 'true'
  for (const control of controlsOf(panel)) control.disabled = true
}

export function releasePanel(panel: HTMLElement) {
  delete panel.dataset['waiting']
  for (const control of controlsOf(panel)) control.disabled = false
}

export function rememberPanel(panel: Element, keepInspection: boolean) {
  const tree = panel.querySelector('.commander-tree')
  const toolbar = panel.querySelector(':scope > .tree-toolbar')
  const choices = panel.querySelector('.dialog-choices')
  const focused = panel.querySelector<HTMLElement>('[data-dialog-choice]:focus')
  const opened = tree?.querySelectorAll<HTMLElement>(
    '[data-tree-ability][data-expanded=true]',
  )
  const mastery = tree?.querySelector('.tree-mastery[data-expanded=true]')
  const memory = {
    expanded: opened
      ? [...opened].map(({ dataset }) => Number(dataset['treeAbility']))
      : null,
    masteryOpen: mastery != null,
    treeScroll: tree?.scrollTop || 0,
    choiceScroll: keepInspection ? choices?.scrollTop || 0 : 0,
    focusedChoice: focused?.dataset['dialogChoice'],
  }
  if (choices) disposeMaterialRoot(choices, false)

  if (tree) {
    disposeMaterialRoot(tree, false)
  }

  if (toolbar) {
    disposeMaterialRoot(toolbar, false)
  }

  return memory
}

export type PanelMemory = ReturnType<typeof rememberPanel>

export function describePanel({ dataset }: HTMLElement, view: DialogView) {
  const { state, data } = view
  const { choices = [], artifactGrantPhase = '' } = data
  dataset['kind'] = state.dialogKind || 'message'
  dataset['commanderPicker'] = String(showsPicker(view))
  dataset['nativeRewards'] = String(
    ['summary', 'assembly'].includes(artifactGrantPhase),
  )
  dataset['tree'] = String(showsTree(view))
  dataset['selectable'] = String(
    choices.some(({ selectable, inspectable }) => selectable || inspectable),
  )
  dataset['choices'] = String(choices.length)
  dataset['detailed'] = String(
    choices.some(
      ({ selectable, label }) => selectable && label && label.length > 35,
    ),
  )
}
