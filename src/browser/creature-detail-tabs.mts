import { closestTarget } from './closest-target.mjs'
import { required } from './required-value.mjs'
import { renderMarkup } from './ui/material-components.mjs'
import { verticalTabsMarkup } from './ui/vertical-tabs.mjs'

interface DetailSelection {
  tab: string
}

interface DetailContent {
  readonly description: string
  readonly statistics: () => string
  readonly mountStatistics: (panel: HTMLElement) => () => void
}

const tabLabels = {
  fr: { description: 'Description', statistics: 'Expérience des troupes' },
  en: { description: 'Description', statistics: 'Troop experience' },
}

export function creatureDetailTabsMarkup(selected: string, language: string) {
  const languageKey = language === 'fr' ? 'fr' : 'en'
  const tabs = verticalTabsMarkup({
    className: 'creature-inspection__tabs',
    label: languageKey === 'fr' ? 'Fiche de créature' : 'Creature sheet',
    horizontal: true,
    items: Object.entries(tabLabels[languageKey]).map(([tab, label]) => ({
      label,
      selected: selected === tab,
      attributes: `id="creature-tab-${tab}" data-creature-tab="${tab}" aria-controls="creature-tab-panel"`,
    })),
  })

  return `${tabs}
    <div id="creature-tab-panel" class="creature-inspection__panel" role="tabpanel" tabindex="0"></div>`
}

export function mountCreatureDetailTabs(
  featured: HTMLElement,
  selection: DetailSelection,
  content: DetailContent,
) {
  const panel = required(
    featured.querySelector<HTMLElement>('#creature-tab-panel'),
    'creature tab panel',
  )

  let disposeStatistics = () => {}

  function showTab() {
    disposeStatistics()
    const statistics = selection.tab === 'statistics'
    panel.dataset.creatureDetail = selection.tab
    panel.setAttribute('aria-labelledby', `creature-tab-${selection.tab}`)
    renderMarkup(panel, statistics ? content.statistics() : content.description)
    featured.scrollTop = 0
    panel.scrollTop = 0
    disposeStatistics = statistics ? content.mountStatistics(panel) : () => {}
  }

  function selectTab(event: Event) {
    const button = closestTarget<HTMLElement>(event, '[data-creature-tab]')
    const tab = button?.dataset.creatureTab
    if (tab === undefined || tab === selection.tab) return

    selection.tab = tab
    showTab()
  }

  featured.addEventListener('click', selectTab)
  showTab()

  return () => {
    disposeStatistics()
    featured.removeEventListener('click', selectTab)
    renderMarkup(panel, '')
  }
}
