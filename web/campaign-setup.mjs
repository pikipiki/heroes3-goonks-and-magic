import { paintCampaign } from './campaign-pictures.mjs'
import { campaignOrders, windowOrders } from './engine/game-orders.mjs'
import { readCampaignSetup } from './engine/state-check.mjs'
import { createStateStore } from './engine/state-store.mjs'
import { required } from './required-value.mjs'
import { renderMarkup, useScreenComponents } from './ui/material-components.mjs'
import { disposeMaterialRoot, showCampaignSetup } from './ui/mui-runtime.mjs'
const PANEL_LABEL = 'Campaign setup'
const STAGES = new Map([
  ['campaign-scenario', 'preparation'],
  ['campaign-intro', 'introduction'],
  ['campaign-loading', 'loading'],
])
const FIRST_STATE = {
  stage: 'preparation',
  screen: {},
  starting: false,
  requested: null,
}
function createPanel() {
  const panel = document.createElement('section')
  panel.className = 'campaign-setup'
  panel.setAttribute('aria-label', PANEL_LABEL)
  return panel
}
function createActions(state, send) {
  function leave() {
    windowOrders.cancel(send)
  }
  function skipIntroduction() {
    campaignOrders.skipScene(send)
  }
  function chooseChapter(chapterId) {
    campaignOrders.chooseScenario(send, chapterId)
    state.publish({ ...state.read(), requested: chapterId })
  }
  function chooseBonus(bonusId) {
    campaignOrders.chooseBonus(send, bonusId)
  }
  function chooseDifficulty(level) {
    campaignOrders.setDifficulty(send, level)
  }
  function start() {
    state.publish({ ...state.read(), starting: true })
    campaignOrders.start(send)
  }
  return {
    leave,
    skipIntroduction,
    chooseChapter,
    chooseBonus,
    chooseDifficulty,
    start,
  }
}
function keepProgress({ starting, requested }, stage, screen) {
  const isConfirmed = requested === screen.campaignScenario?.selected
  return {
    stage,
    screen,
    starting: starting && stage === 'preparation',
    requested: isConfirmed ? null : requested,
  }
}
export function createCampaignSetup({ root, command }) {
  const panel = createPanel()
  const state = createStateStore(FIRST_STATE)
  const services = { state, actions: createActions(state, command) }
  let signature = ''
  function open() {
    required(root.querySelector('.mobile-play'), 'game area').append(panel)
    showCampaignSetup(panel, services)
    useScreenComponents(panel)
  }
  function close() {
    if (!panel.isConnected) {
      return
    }
    disposeMaterialRoot(panel, false)
    panel.remove()
    state.publish(FIRST_STATE)
    signature = ''
  }
  function clearNavigation() {
    const navigation = root.querySelector(':scope>.mobile-nav')
    if (panel.isConnected && navigation?.childElementCount) {
      renderMarkup(navigation, '', { stable: true })
    }
  }
  function receive(stage, frame) {
    const next = JSON.stringify([stage, frame.rect, frame.campaignScenario])
    if (next === signature) {
      return
    }
    signature = next
    const screen = readCampaignSetup(frame) ?? state.read().screen
    state.publish(keepProgress(state.read(), stage, screen))
  }
  function update(frame) {
    const stage = STAGES.get(frame.mode)
    if (!stage) {
      close()
      return
    }
    receive(stage, frame)
    if (!panel.isConnected) {
      open()
    }
    clearNavigation()
    queueMicrotask(clearNavigation)
  }
  function paint(source) {
    if (panel.isConnected) {
      paintCampaign(panel, state.read().screen, source)
    }
    return panel.isConnected
  }
  return { update, paint }
}
