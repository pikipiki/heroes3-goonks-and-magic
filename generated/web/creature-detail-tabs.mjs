import { getLanguage } from './locale-state.mjs'
import { required } from './required-value.mjs'
import { renderMarkup } from './ui/material-components.mjs'
import {
  disposeMaterialRoot,
  readMessage,
  showCreatureDetailTabs,
} from './ui/mui-runtime.mjs'
function ignoreDisposal() {}
export function mountCreatureDetailTabs(featured, selection, content) {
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
    details.querySelector('#creature-tab-panel'),
    'creature tab panel',
  )
  function showTab() {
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
  function selectTab(nextTab) {
    if (nextTab === selection.tab) {
      return
    }
    selection.tab = nextTab
    showTab()
  }
  function disposeTabs() {
    disposeStatistics()
    disposeMaterialRoot(panel, false)
    disposeMaterialRoot(details, false)
  }
  showTab()
  return disposeTabs
}
