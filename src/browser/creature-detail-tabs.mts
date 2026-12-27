import { getLanguage } from './locale-state.mjs'
import { required } from './required-value.mjs'
import { renderMarkup } from './ui/material-components.mjs'
import {
  disposeMaterialRoot,
  readMessage,
  showCreatureDetailTabs,
} from './ui/mui-runtime.mjs'

import type { CreatureDetailTab } from '../components/creature/CreatureDetailTabs/CreatureDetailTabs.types.js'
import type {
  DetailContent,
  DetailSelection,
} from './creature-detail-tabs.types.mjs'

function ignoreDisposal(): void {}

export function mountCreatureDetailTabs(
  featured: HTMLElement,
  selection: DetailSelection,
  content: DetailContent,
): () => void {
  const details = required(
    featured.querySelector('.creature-details'),
    'creature details',
  )
  const language = getLanguage()
  let disposeStatistics = ignoreDisposal

  showCreatureDetailTabs(details, {
    selected: selection.tab,
    label: readMessage('creatureDetail.sheet', language),
    descriptionLabel: readMessage('creatureDetail.description', language),
    statisticsLabel: readMessage('creatureDetail.experience', language),
    onSelect: selectTab,
  })

  const panel = required(
    details.querySelector<HTMLElement>('#creature-tab-panel'),
    'creature tab panel',
  )

  function showTab(): void {
    disposeStatistics()
    const statistics = selection.tab === 'statistics'
    panel.dataset.creatureDetail = selection.tab
    panel.setAttribute('aria-labelledby', `creature-tab-${selection.tab}`)
    renderMarkup(panel, statistics ? content.statistics() : content.description)
    featured.scrollTop = 0
    panel.scrollTop = 0
    disposeStatistics = statistics
      ? content.mountStatistics(panel)
      : ignoreDisposal
  }

  function selectTab(nextTab: CreatureDetailTab): void {
    if (nextTab === selection.tab) {
      return
    }

    selection.tab = nextTab
    showTab()
  }

  function disposeTabs(): void {
    disposeStatistics()
    disposeMaterialRoot(panel, false)
    disposeMaterialRoot(details, false)
  }

  showTab()

  return disposeTabs
}
