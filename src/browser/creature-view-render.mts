import {
  disposeMaterialRoot,
  showCreatureExperience,
  showCreatureInspectionDescription,
} from './ui/mui-runtime.mjs'
import { createUIElement } from './ui/material-components.mjs'
import { inspectionDescription } from './creature-view-texts.mjs'
import { creatureOrders } from './engine/town-orders.mjs'
import { mountCreatureDetailTabs } from './creature-detail-tabs.mjs'
import { mountRankPreview } from './creature-rank-preview.mjs'
import {
  hasCreatureExperience,
  creatureExperienceView,
} from './creature-view-experience.mjs'
import {
  arrangePurchase,
  createFeatured,
  createUpgrades,
  createCreatureHeader,
  preparePurchaseDetails,
} from './creature-view-layout.mjs'
import { keepPictures, restorePictures } from './creature-view-pictures.mjs'
import { getLanguage } from './locale-state.mjs'
import { bindPress } from './mobile-press.mjs'
import {
  detachUIPanel,
  useCreatureOverview,
} from './ui/material-components.mjs'

import type { DetailSelection } from './creature-detail-tabs.types.mjs'
import type { ExperiencedUnit } from './creature-view-experience.mjs'
import type { PreviewCanvas } from './creature-view-paint.mjs'
import type { CreatureViewState, ShownUnit } from './creature-view-state.mjs'
import type { SendOrder } from './engine/order-codes.mjs'
import type { PanelMount } from './ui/material-components.mjs'

export interface ViewSession {
  readonly command: SendOrder
  readonly root: HTMLElement
  readonly panel: HTMLElement
  readonly mount: PanelMount
  readonly navigation: Element
  readonly amount: Element
  readonly syncAdvice: (state: CreatureViewState, unit: ShownUnit) => void
  readonly reducedMotion: MediaQueryList
  state: CreatureViewState
  signature: string
  canvases: readonly PreviewCanvas[]
  selection: DetailSelection
  detailUnit: number | undefined
  disposeDetails: () => void
}

function detachAmount({ amount, root }: ViewSession) {
  const economy = amount.querySelector('.recruit-economy')
  if (economy) {
    disposeMaterialRoot(economy, false)
    economy.remove()
  }

  detachUIPanel(amount, root)
}

export function closeView(session: ViewSession) {
  if (!session.signature) return

  session.disposeDetails()
  session.detailUnit = undefined
  detachAmount(session)
  for (const canvas of session.canvases) {
    canvas.width = 0
    canvas.height = 0
  }

  session.canvases = []
  disposeMaterialRoot(session.panel, false)
  session.panel.replaceChildren()
  session.signature = ''
}

export function resetSelection(session: ViewSession, unit: ShownUnit) {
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

function mountStatistics(
  { selection }: ViewSession,
  unit: ExperiencedUnit,
  target: Element,
) {
  return mountRankPreview(target.querySelector('[data-rank-preview-host]'), {
    ranks: unit.experienceRanks,
    currentRank: unit.experienceRank,
    language: getLanguage(),
    unit,
    selection,
    radarHost: target.querySelector('.creature-inspection__chart'),
  })
}

function renderInspection(session: ViewSession, unit: ShownUnit) {
  const { panel, selection, state } = session
  const description = inspectionDescription(unit)
  const hasTabs = hasCreatureExperience(unit)
  const { featured, details } = createFeatured(unit, {
    isInspection: true,
    hasTabs,
  })
  panel.append(featured)

  function showDescription(host: HTMLElement): void {
    showCreatureInspectionDescription(host, description)
  }

  if (hasTabs) {
    const experiencedUnit = unit
    const experience = creatureExperienceView(experiencedUnit)

    function showStatistics(target: HTMLElement): () => void {
      showCreatureExperience(target, experience)

      return mountStatistics(session, experiencedUnit, target)
    }

    session.disposeDetails = mountCreatureDetailTabs(featured, selection, {
      mountDescription: showDescription,
      mountStatistics: showStatistics,
    })
  } else {
    const descriptionPanel = createUIElement('div')
    descriptionPanel.className = 'creature-inspection__panel'
    descriptionPanel.dataset['creatureDetail'] = 'description'
    details.append(descriptionPanel)
    showDescription(descriptionPanel)
  }

  const upgrades = state.creatureUpgrades || []
  if (upgrades.length) {
    const upgradePanel = createUpgrades(upgrades, unit, state.resourceTypes)
    panel.append(upgradePanel)
    const disposeTabs = session.disposeDetails

    function disposeInspection(): void {
      disposeTabs()
      disposeMaterialRoot(upgradePanel, false)
    }

    session.disposeDetails = disposeInspection
  }
}

export function renderView(
  session: ViewSession,
  unit: ShownUnit,
  signature: string,
) {
  const { panel, root, navigation, state, amount } = session
  const { mode } = state
  session.disposeDetails()
  session.disposeDetails = () => {}
  if (navigation.parentElement === panel) root.append(navigation)

  session.signature = signature
  detachAmount(session)
  const pictures = keepPictures(session.canvases)
  const header = createCreatureHeader(state, unit)
  panel.replaceChildren(header)
  if (mode === 'recruit') {
    const { featured, details } = createFeatured(unit)
    preparePurchaseDetails(details)
    panel.append(featured)
    arrangePurchase(panel, featured, amount, state, unit)
  } else {
    renderInspection(session, unit)
    useCreatureOverview(panel, { mode })
  }

  const close = panel.querySelector<HTMLButtonElement>(
    '[data-presentation-close]',
  )
  if (close) bindPress(close, () => creatureOrders.close(session.command))

  session.canvases = [
    ...panel.querySelectorAll<PreviewCanvas>('[data-preview-creature]'),
  ]
  restorePictures(session.canvases, pictures)
}
