import { windowOrders } from './engine/game-orders.mjs'
import { creatureOrders } from './engine/town-orders.mjs'
import {
  sendCampaignDialogDraft,
  sendCampaignDialogReply,
} from './campaign-dialog-form.mjs'
import { createDialogPainter } from './dialog-painter.mjs'
import { holdPanel, releasePanel } from './dialog-panel.mjs'
import { redrawDialog, updateDialog } from './dialog-session.mjs'
import { isCampaign, isHenchman } from './dialog-state.mjs'
import { createProgressionChoices } from './progression-choices.mjs'
import { required } from './required-value.mjs'
import { createTimer } from './timed-wait.mjs'
import {
  createPanelMount,
  useScreenComponents,
} from './ui/material-components.mjs'
function createSession(options) {
  const { root, command, scriptDraft = sendCampaignDialogDraft } = options
  const progression = createProgressionChoices({ root, command })
  const panel = document.createElement('section')
  panel.className = 'dialog-presentation'
  useScreenComponents(panel)
  panel.setAttribute('aria-labelledby', 'dialog-presentation-title')
  const session = {
    root,
    panel,
    progression,
    command,
    scriptDraft,
    mount: createPanelMount(panel, root),
    painter: createDialogPainter(panel),
    rewardWait: createTimer(120, () => {
      session.rewardWait.stop()
      updateDialog(session, required(session.adventure, 'adventure'), true)
    }),
    state: undefined,
    adventure: undefined,
    key: undefined,
    classic: false,
    inspect: 0,
    lastMode: '',
    treeOpen: false,
    treeFilter: null,
    replyingTo: null,
    draft: null,
  }
  return session
}
function pressChoice({ pointer }, { rect }) {
  const { x: left, y: top, w: width, h: height } = required(rect, 'choice area')
  const point = {
    x: Math.round(left + width / 2),
    y: Math.round(top + height / 2),
  }
  pointer(point, 1)
}
function answerScript(
  { scriptReply = sendCampaignDialogReply },
  session,
  { queryId, kind },
  cancelled,
) {
  const { text, selection } = required(session.draft, 'campaign draft')
  const refusal = kind === 'extended' ? -1 : 0
  const answer = { queryId, selection: cancelled ? refusal : selection, text }
  if (scriptReply(answer)) return
  session.replyingTo = null
  releasePanel(session.panel)
}
function answerDialog(options, session, state, cancelled) {
  const { dialogPresentation: data, dialogKind } = state
  if (isCampaign(state) || isHenchman(state)) {
    session.replyingTo = required(data, 'dialog').queryId
    holdPanel(session.panel)
  }
  if (data?.scriptDialog)
    answerScript(options, session, data.scriptDialog, cancelled)
  else if (cancelled) windowOrders.cancel(options.command)
  else if (dialogKind === 'commander') creatureOrders.close(options.command)
  else windowOrders.confirm(options.command)
}
function inspectChoice(session, index) {
  session.inspect = index
  redrawDialog(session)
}
function pressButton(options, session, { dataset }) {
  const state = required(session.state, 'dialog state')
  const { dialogConfirm, dialogCancel, dialogInfo, dialogChoice } = dataset
  if (dialogConfirm !== undefined || dialogCancel !== undefined)
    answerDialog(options, session, state, dialogCancel !== undefined)
  else if (dataset['commanderTree'] !== undefined) {
    session.treeOpen = !session.treeOpen
    redrawDialog(session)
  } else if (dataset['dialogClassic'] !== undefined) {
    session.classic = true
    updateDialog(session, state)
    options.refresh?.()
  } else if (dialogInfo !== undefined)
    inspectChoice(session, Number(dialogInfo))
  else if (dialogChoice !== undefined) {
    const choice = state.dialogPresentation?.choices?.[Number(dialogChoice)]
    pressChoice(options, required(choice, 'dialog choice'))
  }
}
function selectSkill(options, session, field) {
  const index = Number(field.value)
  const choice = session.state?.dialogPresentation?.choices?.[index]
  if (!choice) return
  if (choice.inspectable) {
    session.inspect = index
    session.key = undefined
    queueMicrotask(() =>
      updateDialog(session, required(session.state, 'dialog state')),
    )
  } else if (choice.selectable && choice.rect) pressChoice(options, choice)
}
export function createDialogPresentation(options) {
  const session = createSession(options)
  const { panel, mount, painter, progression } = session
  window.addEventListener('goonk-language', () => redrawDialog(session))
  panel.addEventListener('change', ({ target }) => {
    if (
      target instanceof HTMLSelectElement &&
      target.matches('[data-commander-choice]')
    )
      selectSkill(options, session, target)
  })
  panel.addEventListener('click', ({ target }) => {
    const button = target instanceof Element && target.closest('button')
    if (button && !button.disabled) pressButton(options, session, button)
  })
  return {
    update: (next) => updateDialog(session, next),
    get classic() {
      return session.classic
    },
    show() {
      session.classic = false
      redrawDialog(session)
      options.refresh?.()
    },
    paint(source) {
      if (progression.paint()) return true
      if (!mount.mounted) return false
      if (!panel.dataset['waiting'])
        painter.paint(source, session.state?.previewUnits?.[0]?.previewKey)
      return true
    },
  }
}
