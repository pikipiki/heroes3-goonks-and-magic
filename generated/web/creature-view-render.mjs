import { disposeMaterialRoot } from './ui/mui-runtime.mjs'
import { creatureOrders } from './engine/town-orders.mjs'
import {
  creatureDetailTabsMarkup,
  mountCreatureDetailTabs,
} from './creature-detail-tabs.mjs'
import { mountRankPreview } from './creature-rank-preview.mjs'
import {
  hasCreatureExperience,
  statisticsMarkup,
} from './creature-view-experience.mjs'
import {
  arrangePurchase,
  createFeatured,
  createUpgrades,
  descriptionPanel,
  headerMarkup,
  inspectionDescription,
  purchaseDetails,
} from './creature-view-layout.mjs'
import { keepPictures, restorePictures } from './creature-view-pictures.mjs'
import { getLanguage } from './locale-state.mjs'
import { bindPress } from './mobile-press.mjs'
import {
  detachUIPanel,
  renderMarkup,
  useCreatureOverview,
} from './ui/material-components.mjs'
function detachAmount({ amount, root }) {
  const economy = amount.querySelector('.recruit-economy')
  if (economy) {
    disposeMaterialRoot(economy, false)
    economy.remove()
  }
  detachUIPanel(amount, root)
}
export function closeView(session) {
  if (!session.signature) return
  session.disposeDetails()
  session.detailUnit = undefined
  detachAmount(session)
  for (const canvas of session.canvases) {
    canvas.width = 0
    canvas.height = 0
  }
  session.canvases = []
  session.panel.replaceChildren()
  session.signature = ''
}
export function resetSelection(session, unit) {
  const isInspection = session.state.mode === 'creature'
  if (
    isInspection &&
    session.detailUnit === unit?.id &&
    (session.selection.tab !== 'statistics' || hasCreatureExperience(unit))
  )
    return
  session.detailUnit = isInspection ? unit?.id : undefined
  session.selection = { tab: 'description' }
}
function mountStatistics({ selection }, unit, target) {
  return mountRankPreview(target.querySelector('[data-rank-preview-host]'), {
    ranks: unit.experienceRanks,
    currentRank: unit.experienceRank,
    language: getLanguage(),
    unit,
    selection,
    radarHost: target.querySelector('.creature-inspection__chart'),
  })
}
function renderInspection(session, unit) {
  const { panel, selection, state } = session
  const description = inspectionDescription(unit)
  const hasTabs = hasCreatureExperience(unit)
  const featured = createFeatured(
    unit,
    hasTabs
      ? creatureDetailTabsMarkup(selection.tab, getLanguage())
      : descriptionPanel(description),
    { isInspection: true, hasTabs },
  )
  panel.append(featured)
  if (hasTabs)
    session.disposeDetails = mountCreatureDetailTabs(featured, selection, {
      description,
      statistics: () => statisticsMarkup(unit),
      mountStatistics: (target) => mountStatistics(session, unit, target),
    })
  const upgrades = state.creatureUpgrades || []
  if (upgrades.length) {
    const upgradePanel = createUpgrades(upgrades, unit, state.resourceTypes)
    panel.append(upgradePanel)
    const disposeTabs = session.disposeDetails
    function disposeInspection() {
      disposeTabs()
      disposeMaterialRoot(upgradePanel, false)
    }
    session.disposeDetails = disposeInspection
  }
}
export function renderView(session, unit, signature) {
  const { panel, root, navigation, state, amount } = session
  const { mode } = state
  session.disposeDetails()
  session.disposeDetails = () => {}
  if (navigation.parentElement === panel) root.append(navigation)
  session.signature = signature
  detachAmount(session)
  const pictures = keepPictures(session.canvases)
  renderMarkup(panel, headerMarkup(state, unit))
  if (mode === 'recruit') {
    const featured = createFeatured(unit, purchaseDetails(unit))
    panel.append(featured)
    arrangePurchase(panel, featured, amount, state, unit)
  } else {
    renderInspection(session, unit)
    useCreatureOverview(panel, { mode })
  }
  const close = panel.querySelector('[data-presentation-close]')
  if (close) bindPress(close, () => creatureOrders.close(session.command))
  session.canvases = [...panel.querySelectorAll('[data-preview-creature]')]
  restorePictures(session.canvases, pictures)
}
