import { progressionOrders } from './engine/hero-orders.mjs'
import {
  campaignDialogDraft,
  renderCampaignDialogForm,
} from './campaign-dialog-form.mjs'
import { closeCampaignMediaViewer } from './campaign-media.mjs'
import { renderCommanderTree } from './commander-tree.mjs'
import {
  createActions,
  createChoices,
  createCopy,
  createHeader,
  createMissingResources,
} from './dialog-content.mjs'
import {
  describePanel,
  holdPanel,
  releasePanel,
  rememberPanel,
} from './dialog-panel.mjs'
import {
  dialogDataOf,
  isCampaign,
  isCommander,
  isHenchman,
  isSummary,
  showsQuery,
} from './dialog-state.mjs'
import { renderMarkup } from './ui/material-components.mjs'
const isAnswered = (session, next) =>
  session.replyingTo !== null && showsQuery(next, session.replyingTo)
const awaitsHenchman = (session, next) =>
  isHenchman(session.state) &&
  session.replyingTo !== null &&
  (next.mode === 'map' || isAnswered(session, next))
function awaitsReward(session, next, settled) {
  const { rewardWait, state } = session
  const adventure = next.mode === 'map' && !next.campaignPending
  if (!adventure) rewardWait.stop()
  if (settled || !adventure || state?.dialogKind !== 'source-campaign')
    return false
  if (!rewardWait.running) {
    session.adventure = next
    rewardWait.start()
  }
  return true
}
const awaitsCampaign = (session, next) =>
  isCampaign(session.state) &&
  !!next.campaignPending &&
  (next.mode === 'map' ||
    (next.mode === 'dialog' && !next.dialogPresentation) ||
    isAnswered(session, next))
function keepsInspection({ state, lastMode }, next) {
  const { mode, dialogKind, windowToken, dialogPresentation: data } = next
  return (
    mode === lastMode &&
    (dialogKind === 'commander' || (!!data && isSummary(data))) &&
    windowToken === state?.windowToken &&
    data?.queryId === state?.dialogPresentation?.queryId
  )
}
function createForm(session, { scriptDialog }, icons) {
  if (!scriptDialog) {
    session.draft = null
    return []
  }
  if (session.draft?.queryId !== scriptDialog.queryId)
    session.draft = campaignDialogDraft(scriptDialog)
  const confirm = () =>
    session.panel.querySelector('[data-dialog-confirm]')?.click()
  return [
    renderCampaignDialogForm(scriptDialog, session.draft, {
      icons,
      onDraft: session.scriptDraft,
      confirm,
    }),
  ]
}
function showTree(session, commanderTree, memory, actions) {
  const toolbar = document.createElement('div')
  toolbar.className = 'tree-toolbar'
  const tree = renderCommanderTree(commanderTree, [], {
    filter: session.treeFilter,
    expanded: memory.expanded,
    masteryOpen: memory.masteryOpen,
    toolbarHost: toolbar,
    onFilter: (skillId) => {
      session.treeFilter = skillId
      queueMicrotask(() => {
        if (toolbar.isConnected) {
          redrawDialog(session)
        }
      })
    },
    onSelect: (choiceId) =>
      progressionOrders.selectCommanderSkill(session.command, choiceId),
  })
  actions.before(tree)
  if (toolbar.hasChildNodes()) {
    actions.before(toolbar)
  }
}
function mountChoices(choices, icons, scroll) {
  renderMarkup(choices, choices.innerHTML)
  choices.scrollTop = scroll
  return [...choices.querySelectorAll('canvas')].map((canvas, index) => ({
    canvas,
    rect: icons[index]?.rect,
  }))
}
function drawDialog(session, view, memory) {
  const { panel, painter } = session
  const { state, data } = view
  const icons = []
  panel.replaceChildren()
  describePanel(panel, view)
  const header = createHeader(view)
  const content = createCopy(view)
  const commanderTree = view.treeOpen ? data.commanderTree : undefined
  const choices = commanderTree ? null : createChoices(view, icons)
  content.append(...createForm(session, data, icons))
  if (state.dialogKind === 'shipyard' && data.confirmDisabled)
    content.append(createMissingResources())
  const actions = createActions(view)
  panel.append(header)
  if (!commanderTree || data.unit) panel.append(content)
  if (choices) panel.append(choices)
  panel.append(actions)
  if (commanderTree) showTree(session, commanderTree, memory, actions)
  painter.icons = icons
  const rects = (data.choices || []).map(({ rect }) => rect)
  painter.expect(
    JSON.stringify([data.title, state.dialogKind, state.rect, rects]),
  )
  if (memory.focusedChoice !== undefined)
    panel
      .querySelector(`[data-dialog-choice="${memory.focusedChoice}"]`)
      ?.focus({ preventScroll: true })
  renderMarkup(header, header.innerHTML)
  renderMarkup(actions, actions.innerHTML)
  if (choices) painter.icons = mountChoices(choices, icons, memory.choiceScroll)
  const tree = panel.querySelector('.commander-tree')
  if (tree) tree.scrollTop = memory.treeScroll
  painter.redraw()
}
function showDialog(session, next) {
  const { root, panel, mount, painter } = session
  const keepInspection = keepsInspection(session, next)
  if (next.mode !== session.lastMode || next.dialogKind !== 'commander')
    session.classic = false
  if (!keepInspection) session.inspect = 0
  session.state = next
  session.lastMode = next.mode
  const data = session.classic ? undefined : dialogDataOf(next)
  mount.toggle(!!data)
  root.toggleAttribute('data-dialog-presentation', !!data)
  if (!data) {
    closeCampaignMediaViewer()
    session.key = undefined
    session.draft = null
    painter.forget()
    return
  }
  const key = JSON.stringify(data)
  if (key === session.key) return
  closeCampaignMediaViewer()
  session.key = key
  const { inspect, treeOpen } = session
  const memory = rememberPanel(panel, keepInspection)
  drawDialog(session, { state: next, data, inspect, treeOpen }, memory)
}
export function updateDialog(session, next, settled = false) {
  const { root, panel, mount, painter, progression } = session
  if (
    awaitsHenchman(session, next) ||
    awaitsReward(session, next, settled) ||
    awaitsCampaign(session, next)
  ) {
    holdPanel(panel)
    return
  }
  session.replyingTo = null
  if (panel.dataset['waiting']) releasePanel(panel)
  if (progression.update(next)) {
    session.state = next
    session.key = undefined
    painter.icons = []
    mount.hide()
    root.setAttribute('data-dialog-presentation', '')
    return
  }
  if (!isCommander(next)) {
    session.treeOpen = false
    session.treeFilter = null
  }
  showDialog(session, next)
}
export function redrawDialog(session) {
  session.key = undefined
  if (session.state) updateDialog(session, session.state)
}
